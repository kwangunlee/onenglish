"""Student lesson orchestration. Only server-side state determines identity and goals."""
import base64
import io
import random
import wave

from core import config, goals, llm, memory, packs, store, stt, tts

from core.learner_text import for_notes
from student.openings import MISSIONS, OPENINGS, OPENING_TOPICS, OPEN_QUESTIONS

TOPICS = {
    "day": ("자유 대화", ""),
    "snack": ("간식 가게", "Role-play a snack shop. You are the shopkeeper. Help the learner choose and politely ask for one snack using 'Can I have ...?'"),
    "animal": ("동물 친구", "Imagine adopting a pet together. Let the learner choose one and describe what it can do using 'It can ...'."),
    "weekend": ("주말 계획", "Plan a fun weekend together. Elicit one activity and a reason, using 'I want to ...'."),
    "space": ("우주 여행", "Pretend you are packing for a trip to the moon. Ask what to bring, using 'I need ...'."),
}

# Practice is deliberately separate from assessed conversation. No account, API or DB.
PRACTICE = {
    "luna": [
        ("Shall we fly to the moon or a star?", "달로 갈까, 별로 갈까?", "Let's go to the moon.", "Let's go to a star."),
        ("What should we take?", "무엇을 챙겨 갈까?", "We need water.", "We need a map."),
        ("What can you see?", "무엇이 보여?", "I see the Earth.", "I see a rocket."),
    ],
    "rocky": [
        ("I found a puppy! Is it big or small?", "강아지를 찾았어! 클까, 작을까?", "It's small.", "It's big."),
        ("What color is it?", "무슨 색이야?", "It's brown.", "It's white."),
        ("What can it do?", "무엇을 할 수 있어?", "It can jump.", "It can run."),
    ],
    "mochi": [
        ("Welcome! What snack would you like?", "어서 와! 어떤 간식이 먹고 싶어?", "Can I have a cookie?", "Can I have an apple?"),
        ("How many would you like?", "몇 개 줄까?", "Just one, please.", "Two, please."),
        ("What would you like to drink?", "무엇을 마시고 싶어?", "Milk, please.", "Water, please."),
    ],
    "zoom": [
        ("Where should we go this weekend?", "이번 주말엔 어디로 갈까?", "Let's go to the beach.", "Let's go to the park."),
        ("What do you want to do there?", "거기서 무엇을 하고 싶어?", "I want to run.", "I want to play."),
        ("What should we bring?", "무엇을 가져갈까?", "Let's bring a ball.", "Let's bring a kite."),
    ],
}
PRACTICE_TOPIC = dict(luna="space", rocky="animal", mochi="snack", zoom="weekend")


def friends(profile):
    return packs.characters_for_level(store.effective_level(profile) if profile else "kids")


def card(character):
    return {k: character.get(k, "") for k in ("id", "name", "name_ko", "tagline_ko")}


def mission(goal, messages, done):
    if not goal:
        return None
    progress = goals.progress(goal, messages, done)
    return dict(topic=goal["topic"], words=goal["words"], used=progress["used"],
                need=progress["need"], achieved=bool(messages) and progress["achieved"])


def dashboard(profile):
    data = {"friends": [card(c) for c in friends(profile)]}
    if profile:
        goal = goals.goal_for_new_chat(profile)
        recent = store.recent_learning(profile["id"], 5)
        data.update(
            mission=mission(goal, [], False),
            topics={k: v[0] for k, v in TOPICS.items()},
            practice=next((text for r in recent if (text := for_notes(r.get("better_form"), 120))), ""),
        )
    else:
        data["scenes"] = {k: TOPICS[v][0] for k, v in PRACTICE_TOPIC.items()}
    return data


def _say(session, answer, character, user=""):
    session["messages"].append({"role": "assistant", "content": answer.text})
    session["mood"] = answer.mood
    session["meaning"] = answer.meaning_ko
    session["hints"] = list(answer.hints)
    session["audio"] = ""
    session["voice_missing"] = False
    try:
        audio = tts.synthesize(answer.text, character=character, rate=0.95,
                               mood=answer.mood, scene=user, style=answer.voice_style)
        if audio:
            session["audio"] = base64.b64encode(audio).decode("ascii")
    except llm.LLMError:
        pass  # Keep the text and allow on-device playback.
    session["voice_missing"] = not session["audio"]


# Match by topic, never by the order of the templates in the teacher's UI.
MISSION_CLIPS = {
    "좋아하는 색 고르기": 0, "동물원에서 만난 동물": 1,
    "간식 가게에서 주문하기": 2, "친구와 주말 계획 세우기": 3,
}
LINE_TOPICS = {
    row[0]: topic for name, rows in OPENINGS.items()
    for row, topic in zip(rows, OPENING_TOPICS[name], strict=True)
}


def free_opener(character_id, level_id, recent):
    """Choose a level-appropriate line, rotating topics across all friends."""
    rows = OPENINGS[character_id]
    topics = OPENING_TOPICS[character_id]
    blocked = {LINE_TOPICS.get(line) for line in recent[:4]}
    options = list(range(len(rows)))
    if level_id == "starter":
        options = [i for i in options if i not in OPEN_QUESTIONS]
    choices = [i for i in options if topics[i] not in blocked] or options
    unseen = [i for i in choices if rows[i][0] not in recent]
    if unseen:
        if level_id in {"explorer", "kids_story", "kids_opinion"}:
            unseen = [i for i in unseen if i in OPEN_QUESTIONS] or unseen
        return random.choice(unseen)
    return max(choices, key=lambda i: recent.index(rows[i][0]))


def mission_clip(character_id, i):
    prefix = "" if character_id == "luna" else character_id + "-"
    return f"openings/{prefix}mission-{i}.mp3"


def scene_clip(character_id, scene):
    if character_id == scene:
        return f"practice/{scene}-0-0.mp3"
    return f"openings/{character_id}-scene-{scene}.mp3"


def first_question(character_id, level_id, goal, topic_key, recent):
    if goal:
        i = MISSION_CLIPS.get(goal["topic"], 4)
        return MISSIONS[i], mission_clip(character_id, i)
    for scene, topic in PRACTICE_TOPIC.items():
        if topic_key == topic:
            return PRACTICE[scene][0], scene_clip(character_id, scene)
    i = free_opener(character_id, level_id, recent)
    row = OPENINGS[character_id][i]
    recent.insert(0, row[0])
    del recent[40:]
    return row, f"openings/{character_id}-{i}.mp3"


GREETING_STYLE = "bright and welcoming, like greeting a friend who just arrived"
_opening_clips = {}


def opening_audio(character, line, clip=None, mood="happy", style=GREETING_STYLE):
    """첫마디를 이후 답과 같은 목소리로. 정해진 문장은 한 번 만들어 모두가 다시 씁니다."""
    raw = None
    try:
        provider = tts.resolve_provider(character)
        # 저장된 MP3는 Kokoro 목소리입니다. 회화 음성이 Kokoro면 그대로 씁니다.
        if provider.is_available() and not (clip and provider.id == "local"):
            key = (provider.id, provider.voice_for(character), provider.cache_version(), line)
            raw = _opening_clips.get(key) if clip else None
            if not raw:
                raw = tts.synthesize(line, character=character, rate=0.95, mood=mood, style=style)
                if raw and clip:
                    while len(_opening_clips) >= 60:
                        _opening_clips.pop(next(iter(_opening_clips)))
                    _opening_clips[key] = raw
    except Exception:
        raw = None  # 아래의 저장된 음성이나 기기 음성으로 대신합니다.
    if not raw and clip:
        try:
            raw = (config.BASE_DIR / "static" / clip).read_bytes()
        except OSError:
            pass
    return base64.b64encode(raw).decode("ascii") if raw else ""


def ask_about_last_time(profile, character, level_id, recent):
    """지난 대화에서 다시 물어볼 일이 있으면 그 이야기로 시작합니다. 없으면 None."""
    try:
        followup, memory_id = memory.opener_followup(profile["id"])
        level = packs.get_level(level_id)
        if not followup or not llm.suitable_followup(level, followup):
            return None
        hello = llm.opener(character, "", followup=followup, recent=recent, level=level,
                           days_since=store.days_since_last_chat(profile["id"]))
    except Exception:
        return None  # 지난 이야기를 못 읽어도 새 대화는 시작할 수 있어야 합니다.
    return None if hello.fallback else (hello, memory_id)


def start(profile, character_id, topic_key, recent=None):
    character = next((c for c in friends(profile) if c["id"] == character_id), None)
    if not character:
        return None
    if not profile:
        rows = PRACTICE[character_id]
        return dict(friend=card(character), rows=rows, title=TOPICS[PRACTICE_TOPIC[character_id]][0])
    level = store.effective_level(profile)
    goal = goals.goal_for_new_chat(profile)
    title, prompt = TOPICS.get(topic_key, TOPICS["day"])
    if goal:
        title, prompt = goal["topic"], ""
    if recent is None:
        recent = []
    known = None if goal or prompt else ask_about_last_time(profile, character, level, recent)
    if known:
        hello, followup_id = known
        line, meaning, hints, mood = hello.text, hello.meaning_ko, list(hello.hints), hello.mood
        audio = opening_audio(character, line, mood=mood, style=hello.voice_style)
    else:
        row, clip = first_question(character_id, level, goal, topic_key, recent)
        line, meaning, *hints = row
        followup_id, mood = None, ""
        audio = opening_audio(character, line, clip)
    return dict(friend=card(character), title=title, done=False, goal=goal, prompt=prompt,
                messages=[{"role": "assistant", "content": line}], sid=None, voice_turns=0,
                level=level, meaning=meaning, hints=hints, audio=audio, voice_missing=not audio,
                mood=mood, followup_id=followup_id)


def visible(session):
    if "rows" in session:
        return session
    fields = ("friend", "title", "meaning", "hints", "audio", "voice_missing")
    data = {k: session[k] for k in fields}
    data.update(mood=session.get("mood", ""), new_achievement=session.get("new_achievement", False),
                messages=session["messages"][-15:], count=len(session["messages"]) // 2,
                mission=mission(session["goal"], session["messages"], session["done"]))
    return data


class TryAgain(Exception):
    """Safe learner-facing message."""


def decode_audio(value):
    try:
        if not isinstance(value, str) or len(value) > 1_400_000:
            raise ValueError
        raw = base64.b64decode(value, validate=True)
        with wave.open(io.BytesIO(raw)) as wav:
            if (wav.getnchannels(), wav.getsampwidth(), wav.getframerate()) != (1, 2, 16000):
                raise ValueError
            if not 1 <= wav.getnframes() <= 31 * 16000:
                raise ValueError
        return raw
    except (ValueError, wave.Error, EOFError, OverflowError):
        raise TryAgain("녹음을 읽지 못했어요. 짧게 다시 말해 주세요.") from None


def respond(profile, session, event):
    level = packs.get_level(session["level"])
    voice = event.get("kind") == "voice"
    if voice:
        raw = decode_audio(event.get("wav"))
        try:
            text = stt.transcribe(raw, adult=level["audience"] == "adults")
        except llm.LLMError:
            raise TryAgain("마이크 소리를 글로 바꾸지 못했어요. 키보드로 보내 볼까요?") from None
    else:
        text = str(event.get("text", "")).strip()
    if not text:
        raise TryAgain("소리가 잘 안 들렸어요. 마이크 가까이에서 한 번 더 말해 볼까요?")
    if len(text) > 500:
        raise TryAgain("조금 더 짧게 이야기해 주세요.")
    text = llm.protect_input(text)
    if not text:
        raise TryAgain("전화번호나 주소 같은 개인정보는 빼고 말해 주세요.")
    pid, messages = profile["id"], session["messages"]
    character = packs.get_character(session["friend"]["id"])
    history = messages + [{"role": "user", "content": text}]
    goal, task, block = session["goal"], None, session["prompt"]
    if goal:
        achieved_before_turn = goals.progress(goal, messages, session["done"])["achieved"]
        before = goals.progress(goal, history, session["done"])
        block = goals.prompt_block(goal, before)
        if not before["achieved"]:
            task = goals.task_note(goal)
    memories, learning = memory.recall(pid)
    try:
        answer = llm.reply(character=character, level=level, history=messages,
                           user_text=text, memories=[] if session["prompt"] else memories, learning=learning,
                           child_name=profile["name"], goal_block=block or None, task_note=task)
    except llm.LLMError:
        raise TryAgain("친구에게 연결되지 않았어요. 다시 보내거나 체험 대화를 이용해 주세요.") from None
    # A greeting alone must not count as a lesson. Failed AI requests are retryable.
    try:
        if not session["sid"]:
            session["sid"] = store.start_session(pid, character["id"], goal["id"] if goal else None)
        sid = session["sid"]
        greeting = messages[0]["content"] if len(messages) == 1 else None
        store.add_exchange(sid, text, answer.text, greeting)
    except Exception:
        raise TryAgain("대화를 저장하지 못했어요. 연결을 확인하고 다시 보내 주세요.") from None
    if followup_id := session.pop("followup_id", None):
        try:
            store.mark_opener_used(followup_id)  # 대답을 들은 뒤에만 물어본 것으로 칩니다.
        except Exception:
            pass
    messages.append(history[-1])
    session["voice_turns"] += int(voice)
    _say(session, answer, character, text)
    if goal:
        session["done"] = session["done"] or bool(answer.task_done)
        session["new_achievement"] = (not achieved_before_turn
                                      and goals.progress(goal, messages, session["done"])["achieved"])
        save_progress(session, pid)


def save_progress(session, pid):
    goal = session["goal"]
    try:
        if store.get_goal(goal["id"]):
            goals.save(session["sid"], pid, goal,
                       goals.progress(goal, session["messages"], session["done"]))
        session["pending_goal"] = False
    except Exception:
        session["pending_goal"] = True  # Retry after the next answer or on exit.


def finish(profile, session):
    sid, messages = session["sid"], session["messages"]
    if not sid or len(messages) < 2:
        if sid:
            store.end_session(sid)
        return None
    lines = [m["content"] for m in messages if m["role"] == "user"]
    if session.get("pending_goal"):
        save_progress(session, profile["id"])
    review, warning = None, False
    if len(lines) >= memory.MIN_CHILD_TURNS:
        result = memory.extract_and_save(profile_id=profile["id"], session_id=sid,
                                         messages=messages, child_name=profile["name"],
                                         remember_life=not bool(session["prompt"]))
        warning = bool(result["error"])
        if result["learning"]:
            review = next((dict(en=r["better_form"], ko=r.get("note_ko") or "")
                           for r in store.recent_learning(profile["id"], 10)
                           if r.get("session_id") == sid and r.get("better_form")), None)
    store.end_session(sid)
    return dict(friend=session["friend"], title=session["title"], count=len(lines),
                voice=session["voice_turns"], lines=lines[-3:], review=review,
                mission=mission(session["goal"], messages, session["done"]), warning=warning,
                goal_warning=session.get("pending_goal", False))


def example_audio(state, which):
    """Read only an already displayed line. No free-form TTS endpoint or recorded voice."""
    state.pop("clip_fallback", None)
    if type(which) is not int or which < 0 or state.get("demo") or not state.get("profile"):
        return ""
    screen = state["screen"]
    friend = None
    if screen == "chat":
        choices = state["lesson"]["hints"]
        friend = state["lesson"]["friend"]["id"]
    elif screen == "summary":
        result = state["result"]
        choices = [*result["lines"], (result.get("review") or {}).get("en")]
        friend = result["friend"]["id"]
    elif screen == "characters":
        choices = [state.get("review_phrase")]
    else:
        return ""
    if which >= len(choices):
        return ""
    text = for_notes(choices[which], 300)
    if not text:
        return ""
    cache = state.setdefault("example_clips", {})
    character = packs.get_character(friend) if friend else friends(state["profile"])[0]
    try:
        provider = tts.resolve_provider(character)
        key = (character["id"], provider.id, provider.voice_for(character), text, provider.cache_version())
    except llm.LLMError:
        state["clip_fallback"] = text
        return ""
    if key not in cache:
        try:
            raw = tts.synthesize(text, character=character, rate=0.95, mood="gentle")
        except llm.LLMError:
            raw = None
        if not raw:
            state["clip_fallback"] = text
            return ""
        if len(cache) >= 8:
            cache.pop(next(iter(cache)))
        cache[key] = base64.b64encode(raw).decode("ascii")
    return cache[key]
