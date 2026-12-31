"""Role-specific read models for the classroom. No student transcript is needed here."""

from collections import defaultdict
from datetime import date, datetime, timedelta

from core import config, goals, store


def local_time(value: str | None) -> datetime | None:
    """Display old UTC records and newer records in the same school time zone."""
    if not value:
        return None
    try:
        stamp = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    if stamp.tzinfo is None:
        stamp = stamp.replace(tzinfo=store.KST)
    return stamp.astimezone(store.KST)


def _sessions(ids: list[int], since: str):
    """Project only the session date and student answer count, even on Firestore."""
    if config.db_backend() == "firestore":
        from core import store_firestore as fs
        from google.cloud.firestore_v1.base_query import FieldFilter
        for pid in ids:
            query = fs._sessions(pid).where(
                filter=FieldFilter("started_at", ">=", since)
            ).select(["started_at", "user_turns"])
            for doc in query.stream():
                data = doc.to_dict()
                turns = data.get("user_turns")
                if turns is None:  # Legacy records without the counter.
                    turns = fs._count(doc.reference.collection("messages").where(
                        filter=FieldFilter("role", "==", "user")
                    ))
                yield pid, data["started_at"], turns
        return

    with store.connect() as conn:
        for offset in range(0, len(ids), 500):
            batch = ids[offset:offset + 500]
            placeholders = ", ".join("?" for _ in batch)
            rows = conn.execute(
                "SELECT s.profile_id, s.started_at,"
                " (SELECT COUNT(*) FROM messages m WHERE m.session_id = s.id"
                "  AND m.role = 'user') AS answers"
                " FROM sessions s WHERE s.started_at >= ?"
                f" AND s.profile_id IN ({placeholders})",
                (since, *batch),
            )
            for row in rows:
                yield row["profile_id"], row["started_at"], row["answers"]


def participation(ids: list[int], start: date, end: date) -> dict:
    """Sessions belong to their start date. Opening a chat does not count as answering."""
    counts = {pid: {"opened": 0, "answered": 0, "turns": 0} for pid in ids}
    # ISO timestamps may have different offsets. Filter exactly after conversion.
    for pid, raw, turns in _sessions(ids, (start - timedelta(days=1)).isoformat()):
        stamp = local_time(raw)
        if stamp and start <= stamp.date() <= end:
            counts[pid]["opened"] += 1
            counts[pid]["answered"] += int(turns > 0)
            counts[pid]["turns"] += turns
    return counts


def goal_status(goal: dict | None, results: list[dict]) -> tuple[str, str]:
    """Use one real session. Never merge partial attempts into a fictitious pass."""
    if not goal:
        return "자유 대화", ""
    if any(r["achieved"] for r in results):
        return "달성", "좋아하는 주제로 한 문장 더 말해 보게 해 주세요."
    last = max(results, key=lambda r: r.get("updated_at") or "", default={})
    used = set(last.get("words_used") or [])
    todo = [w for w in goal["words"] if w not in used]
    if len(used) < goals.required_words(goal) and todo:
        cue = next((t.get("cue") for t in TEMPLATES.values()
                    if t.get("topic") == goal.get("topic") and t.get("words") == goal["words"]), None)
        if cue:
            other = next(w for w in goal["words"] if w != todo[0])
            question = cue.format(todo[0], other)
            return "연습 중", f"목표 단어 ‘{todo[0]}’ · {question}"
        return "연습 중", f"‘{todo[0]}’을 넣어 짧은 질문을 건네 보세요."
    if goal.get("task") and not last.get("task_done"):
        return "연습 중", goal["task"]
    return "연습 중", "목표 표현을 한 문장으로 말해 보게 해 주세요."


def next_step(profile: dict, counts: dict, prompt: str) -> tuple[int, str, str]:
    if not store.profile_has_password(profile):
        return 0, "비밀번호 필요", "학생 정보에서 개인 비밀번호를 먼저 설정해 주세요."
    if counts["opened"] and not counts["turns"]:
        return 1, "첫 답변 돕기", "마이크를 함께 확인하고 짧게 “Hi!”로 시작해 보세요."
    if not counts["turns"]:
        return 2, "대화 전", prompt or "캐릭터를 고르고 “How are you?”로 인사해 보세요."
    if counts["turns"] == 1:
        return 3, "한 번 더", prompt or "아이의 답을 짧게 따라 해주고 “Can you tell me more?”로 이어 보세요."
    if prompt:
        return 4, "목표 확인", prompt
    return 5, "대화 이어가기", "기억나는 표현 하나를 골라 다시 말해 보게 해 주세요."


def classroom(profiles: list[dict], day: date, days: int) -> list[dict]:
    if not profiles:
        return []
    counts = participation([p["id"] for p in profiles], day - timedelta(days=days - 1), day)
    available = store.list_goals()
    active = {p["id"]: goals.active_goal(p, day.isoformat(), available=available)
              for p in profiles}
    records = defaultdict(list)
    for gid in {goal["id"] for goal in active.values() if goal}:
        for result in store.goal_results_for_goal(gid):
            records[(gid, result["profile_id"])].append(result)

    rows = []
    for p in profiles:
        pid = p["id"]
        goal = active[pid]
        status, prompt = goal_status(goal, records.get(((goal or {}).get("id"), pid), []))
        order, label, hint = next_step(p, counts[pid], prompt)
        if order > 2 and status == "달성":
            order, label = 5, "자유 대화"
        rows.append({"profile": p, **counts[pid], "goal": goal, "status": status,
                     "priority": order, "label": label, "hint": hint})
    return sorted(rows, key=lambda r: (r["priority"], r["profile"]["name"]))


# These are editable classroom prompts, never sample results.
TEMPLATES = {
    "직접 입력": {},
    "입문 · 좋아하는 색": {
        "topic": "좋아하는 색 고르기", "words": ["red", "blue", "yellow"],
        "cue": "I like blue. Do you like {0} or {1}?",
        "expressions": ["Red or blue?", "I like blue."], "min_words": 1,
    },
    "입문 · 동물원": {
        "topic": "동물원에서 만난 동물", "words": ["lion", "tiger", "monkey"],
        "cue": "Do you see a {0} or a {1}?",
        "expressions": ["I see a lion.", "It's big!"], "min_words": 2,
    },
    "초급 · 간식 가게": {
        "topic": "간식 가게에서 주문하기", "words": ["apple", "milk", "juice"],
        "cue": "Would you like an apple, some milk or some juice?",
        "expressions": ["Can I have some juice, please?", "Here you are."],
        "task": "먹고 싶은 간식이나 음료를 한 가지 주문하기", "min_words": 1,
    },
    "중급 · 주말 계획": {
        "topic": "친구와 주말 계획 세우기", "words": ["park", "play", "ride", "bike"],
        "cue": "What should we do at the park this weekend?",
        "expressions": ["Let's go to the park!", "Do you want to ride a bike?"],
        "task": "주말에 함께 할 일을 친구에게 제안하기", "min_words": 2,
    },
}
