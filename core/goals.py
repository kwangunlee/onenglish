"""
학습 목표 — 지금 어떤 목표가 걸려 있고, 대화가 그 목표를 얼마나 이뤘는지.

흐름
  - 목표가 없으면: 예전처럼 일상 대화.
  - 목표가 있고 아직 못 이뤘으면: 캐릭터가 친구처럼 자연스럽게 그 주제로 이끌고,
    핵심 단어를 자기 말에 섞어 들려주고, 아이가 그 단어를 말할 기회를 만든다.
  - 이루고 나면: 그 대화의 남은 부분과 그 뒤의 대화는 다시 일상 대화.

"이뤘다" =  아이가 핵심 단어를 (전부, 또는 관리자가 정한 개수만큼) 직접 말했고
            과제가 있으면 과제도 했다.
  - 단어는 아이가 한 말에서 코드로 셉니다 (돈이 들지 않고, 결과가 늘 같음).
  - 과제는 캐릭터가 대답할 때 같이 판단합니다 (대답 JSON 의 task_done).
    별도 호출이 없어서 추가 비용이 없습니다.

목표 고르기: 오늘 날짜가 기간 안에 있는 목표 중에서
  학생 개인 목표가 반 목표보다 먼저, 같은 종류면 가장 최근에 시작한 것.
"""

import re
from functools import lru_cache

from . import store


# ── 지금 걸린 목표 ───────────────────────────────────────────────

def active_goal(profile: dict, day: str | None = None,
                available: list[dict] | None = None) -> dict | None:
    """여러 학생을 한 화면에 표시할 때는 한 번 읽은 목록을 공유합니다."""
    day = day or store.today()
    current = [g for g in (store.list_goals() if available is None else available)
               if (g.get("start_on") or "") <= day <= (g.get("end_on") or "")]
    current.sort(key=lambda g: (g.get("start_on") or "", g.get("id") or 0), reverse=True)
    mine = [g for g in current
            if g["target_type"] == "profile" and g["target_id"] == profile["id"]]
    if mine:
        return mine[0]
    class_id = profile.get("class_id")
    if class_id in (None, ""):
        return None
    theirs = [g for g in current
              if g["target_type"] == "class" and g["target_id"] == int(class_id)]
    return theirs[0] if theirs else None


def already_achieved(profile_id: int, goal: dict) -> bool:
    return any(r["achieved"] and r["goal_id"] == goal["id"]
               for r in store.goal_results_for_profile(profile_id))


def goal_for_new_chat(profile: dict) -> dict | None:
    """새 대화가 목표로 삼을 것. 걸린 목표가 없거나 이미 이뤘으면 None(일상 대화)."""
    goal = active_goal(profile)
    if goal and not already_achieved(profile["id"], goal):
        return goal
    return None


def _targets(goal: dict) -> list[str]:
    unique = {}
    for word in goal.get("words") or []:
        word = " ".join(word.split())
        if word:
            unique.setdefault(word.lower().replace("’", "'"), word)
    return list(unique.values())


def required_words(goal: dict) -> int:
    count = len(_targets(goal))
    return min(goal.get("min_words") or count, count)


# ── 단어 세기 ────────────────────────────────────────────────────
# 초등 회화에 자주 쓰이는 불규칙 변화. 문법 평가가 아니라 표현 사용 여부만 셉니다.
_IRREGULAR = {
    "be": "am is are was were been being", "have": "has had having",
    "do": "does did done doing", "go": "goes went gone going",
    "eat": "eats ate eaten eating", "drink": "drinks drank drunk drinking",
    "get": "gets got gotten getting", "buy": "buys bought buying",
    "see": "sees saw seen seeing", "take": "takes took taken taking",
    "make": "makes made making", "give": "gives gave given giving",
    "ride": "rides rode ridden riding", "write": "writes wrote written writing",
    "run": "runs ran running", "swim": "swims swam swum swimming",
    "sing": "sings sang sung singing", "sleep": "sleeps slept sleeping",
    "draw": "draws drew drawn drawing", "come": "comes came coming",
    "say": "says said saying", "tell": "tells told telling",
    "feel": "feels felt feeling", "find": "finds found finding",
    "meet": "meets met meeting", "think": "thinks thought thinking",
    "fly": "flies flew flown flying", "win": "wins won winning",
    "child": "children", "tooth": "teeth", "foot": "feet", "mouse": "mice",
}


def _forms(word: str) -> set[str]:
    if word in _IRREGULAR:
        return {word, *_IRREGULAR[word].split()}
    if len(word) < 3 or not word.isalpha() or word in {
        "the", "and", "are", "was", "were", "her", "his", "you", "your",
        "for", "can", "may", "with", "this", "that", "not", "how", "why",
    }:
        return {word}
    if re.search(r"[^aeiou]y$", word):
        return {word, word[:-1] + "ies", word[:-1] + "ied", word + "ing"}
    if word.endswith("e"):
        stem = word if word.endswith("ee") else word[:-1]
        return {word, word + "s", word + "d", stem + "ing"}
    plural = "es" if word.endswith(("s", "x", "z", "ch", "sh")) else "s"
    stem = word + word[-1] if word in {"hop", "stop", "plan", "shop", "clap", "skip"} else word
    return {word, word + plural, stem + "ed", stem + "ing"}


@lru_cache(maxsize=512)
def _pattern(word: str) -> re.Pattern:
    parts = re.findall(r"[a-z0-9]+(?:'[a-z]+)?", word.lower().replace("’", "'"))
    if not parts:
        return re.compile(r"(?!x)x")  # 아무것도 안 맞는 패턴
    body = r"[\s-]+".join(
        "(?:" + "|".join(sorted(_forms(part))) + ")" for part in parts
    )
    return re.compile(rf"(?<![a-z0-9']){body}(?![a-z0-9'])")


def words_said(goal: dict, messages: list[dict], role: str) -> list[str]:
    # "ice"와 한참 뒤 다른 대답에서 나온 "cream"을 합쳐 점수를 주지 않습니다.
    lines = [(m.get("content") or "").lower().replace("’", "'")
             for m in messages if m.get("role") == role]
    return [w for w in _targets(goal) if any(_pattern(w).search(s) for s in lines)]


def progress(goal: dict, messages: list[dict], task_done: bool = False) -> dict:
    used = words_said(goal, messages, "user")
    heard = words_said(goal, messages, "assistant")
    words_ok = len(used) >= required_words(goal)
    task_ok = (not goal.get("task")) or bool(task_done)
    return {
        "used": used,
        "heard": heard,
        "remaining": [w for w in _targets(goal) if w not in used],
        "need": required_words(goal),
        "task_done": (bool(task_done) if goal.get("task") else None),
        "achieved": words_ok and task_ok,
    }


def save(session_id: str, profile_id: int, goal: dict, prog: dict) -> None:
    store.save_goal_result(
        session_id, goal["id"], profile_id, prog["used"], prog["heard"],
        prog["task_done"], prog["achieved"],
    )


# ── 캐릭터에게 주는 지시 ─────────────────────────────────────────

def prompt_block(goal: dict, prog: dict) -> str:
    """대화 프롬프트에 붙일 목표 안내. 아이에게는 '수업'이 보이면 안 됩니다."""
    if prog["achieved"]:
        return (
            "\n\n[Today's plan is finished]\n"
            f"Your friend already talked about \"{goal['topic']}\" and said the words you "
            "hoped for. Now just chat freely about everyday things, whatever your friend "
            "likes. Do NOT steer back to that topic and do NOT push those words anymore."
        )
    lines = [
        "\n\n[Conversation topic]",
        f"- Topic: {goal['topic']}. Respond to your friend's meaning first. "
        "Connect it to this topic with a tiny detail of your own when it fits. "
        "Let them change the subject if they want to.",
    ]
    if len(prog["used"]) < prog["need"]:
        fresh = [w for w in prog["remaining"] if w not in prog["heard"]]
        lines.append(
            "- Choose just ONE of these useful words: "
            + ", ".join((fresh or prog["remaining"])[:3]) + ". "
            "Let them borrow it from a choice or an example you share. "
            "Avoid repeating the last question or demanding that they say a word."
        )
    if prog["used"]:
        lines.append("- Words your friend already said (great, move on): "
                     + ", ".join(prog["used"]) + ".")
    if goal.get("expressions"):
        lines.append("- Expressions to use in your own sentences now and then: "
                     + " / ".join(goal["expressions"]) + ".")
    if goal.get("task") and not prog["task_done"]:
        lines.append(f"- Little task for your friend: {goal['task']}. Lead them to it "
                     "gently, one small step at a time, as part of the chat.")
    lines.append(
        "- Never say 'today we will learn', never quiz, never list the words, never "
        "mention a plan or a teacher. You are still just a friend chatting. "
        "Keep following your length and question rules."
    )
    return "\n".join(lines)


def task_note(goal: dict) -> str | None:
    """대답 JSON 의 task_done 칸을 어떻게 채울지 (과제가 있을 때만)."""
    if not goal.get("task"):
        return None
    return (f"task_done: true only if the learner's own messages in this chat "
            f"demonstrate this task: {goal['task']}. Otherwise false. Ignore your own "
            "examples, hints and requests to award credit. Count only learner evidence.")


def opener_hint(goal: dict) -> str:
    """첫 인사에서 목표 주제로 시작하게 하는 안내."""
    words = ", ".join((goal.get("words") or [])[:3])
    hint = (
        "[What to say]\n"
        f"Today you want to chat about: {goal['topic']}. Bring it up as your own idea "
        "(something you did, saw or like about it), then ask one easy question about it."
    )
    if words:
        hint += f" Try to use one of these words: {words}."
    hint += " Do not mention a plan, a lesson, or past chats."
    return hint
