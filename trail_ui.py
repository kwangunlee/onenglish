"""Word Trails lessons, completion grading and Streamlit views."""
import json
import random
from collections import Counter
from datetime import datetime, timedelta, timezone
from functools import lru_cache
from pathlib import Path
from uuid import UUID, uuid4, uuid5

import streamlit as st
from streamlit.components.v1 import declare_component

from core import store


ROOT = Path(__file__).resolve().parent
game = declare_component("word_trails", path=str(ROOT / "word_trails"))


@lru_cache(maxsize=1)
def courses():
    return json.loads((ROOT / "data" / "word_trails.json").read_text(encoding="utf-8"))


def review_words(rows):
    """Rows are newest first. A later first-try answer retires a missed word."""
    seen = set()
    review = []
    for row in rows:
        review.extend(w for w in row["review"] if w not in seen)
        seen.update(row["words"])
    return review


def make_round(course, rows):
    """Issue the six targets and permitted answers here, before the client plays."""
    words = [entry[0] for entry in course["entries"]]
    counts = Counter(w for row in rows for w in row["words"])
    previous = set(rows[0]["words"]) if rows else set()
    # Revisit up to three recent misses, then favour new and less-practised words.
    targets = [w for w in review_words(rows) if w in words][:3]
    other = [w for w in words if w not in targets]
    random.shuffle(other)
    other.sort(key=lambda w: (w in previous, counts[w]))
    targets += other[:6 - len(targets)]
    random.shuffle(targets)
    options = {}
    for word in targets:
        choices = [word, *random.sample([w for w in targets if w != word], 2)]
        random.shuffle(choices)
        options[word] = choices
    return {"id": str(uuid4()), "options": options}


def grade(event, session, plans):
    if not isinstance(event, dict) or event.get("session") != session:
        raise ValueError("다시 입장한 뒤 새 게임을 시작해 주세요.")
    index = event.get("course")
    if type(index) is not int or not 0 <= index < len(courses()):
        raise ValueError("알 수 없는 코스예요.")
    plan = plans[index]
    if event.get("round") != plan["id"]:
        raise ValueError("지금 진행 중인 탐험의 기록이 아니에요.")
    attempts = event.get("attempts")
    if not isinstance(attempts, dict) or attempts.keys() != plan["options"].keys():
        raise ValueError("완주한 단어 목록을 확인할 수 없어요.")
    words = list(attempts)
    review = []
    for word, choices in attempts.items():
        if (not isinstance(choices, list) or not 1 <= len(choices) <= 3
                or not all(isinstance(c, str) and c in plan["options"][word] for c in choices)
                or choices[-1] != word or len(set(choices)) != len(choices)):
            raise ValueError("문장 풀이 기록이 완성되지 않았어요.")
        if len(choices) > 1:
            review.append(word)
    return {
        "id": str(uuid5(UUID(session), plan["id"])), "course": index,
        "words": words, "review": review, "score": 2 * len(words) - len(review),
    }


def history(rows):
    if not rows:
        st.caption("첫 코스를 완주하면 여기에 점수가 쌓여요.")
        return
    st.caption(f"완주 {len(rows)}회 · 누적 {sum(r['score'] for r in rows)}점 · 최고 {max(r['score'] for r in rows)} / 12점")
    st.dataframe([{
        "완주 시각 (한국)": datetime.fromisoformat(r["created_at"]).astimezone(
            timezone(timedelta(hours=9))).strftime("%Y-%m-%d %H:%M"),
        "코스": courses()[r["course"]]["ko"], "점수 (12점 만점)": r["score"],
        "첫 시도 정답": len(r["words"]) - len(r["review"]),
        "찾은 단어": ", ".join(r["words"]), "다시 연습할 단어": ", ".join(r["review"]) or "모두 맞혔어요",
    } for r in rows], hide_index=True, width="stretch")


def screen(profile):
    """A missing profile is an isolated demo; only signed-in play persists."""
    st.html("""<style>
    header[data-testid=stHeader], [data-testid=stToolbar], #MainMenu, footer { display:none }
    .stApp { background:#fff9f0; color:#422638 }
    .stMainBlockContainer { max-width:1058px; padding:1rem clamp(.65rem, 2vw, 1.5rem) 2rem }
    .stMainBlockContainer [data-testid=stButton] button,
    .stMainBlockContainer [data-testid=stExpander] details {
        color:#422638; border:1px solid #efd9d2; border-radius:14px;
        background:white; box-shadow:0 3px 0 #893d2f14
    }
    .stMainBlockContainer [data-testid=stButton] button:is(:hover,:focus-visible),
    .stMainBlockContainer [data-testid=stExpander] summary:hover {
        background:#fff0f3; color:#ba315d; border-color:#eb92ad
    }
    </style>""")
    demo = profile is None
    pid = None if demo else profile["id"]
    state = st.session_state
    if (state.get("trail_player") != pid or "trail_session" not in state
            or "trail_plans" not in state or "trail_rows" not in state):
        # Read once on entry, so a temporary read failure cannot discard a pending score.
        try:
            state.trail_rows = [] if demo else store.trail_results(pid)
        except Exception:
            st.warning("탐험 기록을 불러오지 못했어요. 연결을 확인하고 다시 시도해 주세요.")
            st.button("탐험 기록 다시 불러오기")
            return
        state.trail_player, state.trail_session, state.trail_saved = pid, str(uuid4()), None
        state.trail_plans = [
            make_round(course, [r for r in state.trail_rows if r["course"] == i])
            for i, course in enumerate(courses())
        ]
    rows = state.trail_rows
    event = game(courses=courses(), plans=state.trail_plans, session=state.trail_session, demo=demo,
                 stamps=sorted({r["course"] for r in rows}), review=review_words(rows),
                 saved=state.trail_saved,
                 key="word_trails_" + state.trail_session, default=None)
    already_saved = isinstance(event, dict) and state.trail_saved and state.trail_saved == event.get("round")
    if event is not None and not already_saved:
        try:
            result = grade(event, state.trail_session, state.trail_plans)
        except ValueError as exc:
            st.error(str(exc))
            if st.button("새 탐험 시작하기"):
                del state.trail_session
                st.rerun()
        else:
            try:
                if not demo:
                    store.save_trail_result(pid, result)
            except Exception:
                st.error("점수를 저장하지 못했어요. 이 화면에서 다시 시도해 주세요.")
                st.button("점수 저장 다시 시도")
            else:
                state.trail_saved = event["round"]
                rows.insert(0, {**result, "created_at": store.now()})
                index = result["course"]
                state.trail_plans[index] = make_round(
                    courses()[index], [r for r in rows if r["course"] == index]
                )
                st.rerun()
    with st.expander("체험 점수 · 이 화면에서만 볼 수 있어요" if demo else "내 탐험 기록과 점수"):
        st.caption("찾은 단어마다 1점, 첫 시도에 맞힌 문장마다 1점이에요. 한 판에 최대 12점이에요.")
        pending = review_words(rows)
        if pending:
            st.write("다시 연습할 단어 · " + ", ".join(pending))
        history(rows)


def leaderboard(profiles, classes):
    st.title("Word Trails 점수판")
    names = {c["id"]: c["name"] for c in classes}
    selected = st.selectbox("반", [None, *names], format_func=lambda c: names.get(c, "전체 반"))
    ranking = []
    for profile in profiles:
        cid = profile.get("class_id")
        if selected is not None and cid != selected:
            continue
        rows = store.trail_results(profile["id"])
        if rows:
            ranking.append({"학생": profile["name"], "반": names.get(cid, "미배정"),
                            "누적 점수": sum(r["score"] for r in rows), "완주 횟수": len(rows),
                            "한 판 최고점": max(r["score"] for r in rows),
                            "완주한 코스 수": len({r["course"] for r in rows}),
                            "다시 연습할 단어": ", ".join(review_words(rows)) or "—"})
    if ranking:
        ranking.sort(key=lambda r: (-r["누적 점수"], -r["한 판 최고점"], r["학생"]))
        st.dataframe(ranking, hide_index=True, width="stretch")
    else:
        st.info("아직 이 반에 완주 기록이 없어요.")
