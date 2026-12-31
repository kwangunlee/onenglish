"""회화, 지난 이야기, 화면 힌트에 공통으로 적용할 짧은 텍스트 검사.

모든 개인정보를 판별할 수 있는 필터가 아닙니다. 연락처 등 알아보기 쉬운 입력을
앱에서 저장하기 전에 걸러 내고, 지난 대화에서 다시 가져올 내용은 더 좁게 고릅니다.
"""

import re
import unicodedata


_CONTACT = re.compile(
    r"[\w.+-]+@[\w.-]+\.\w+|(?:https?://|www\.)\S+"
    r"|(?:\d[\s().-]*){8,}"
    r"|\b(?:phone number|home address|email address|password|my address|"
    r"my school is|i live at|kakao(?:talk)? id)\b"
    r"|전화\s*번호|핸드폰\s*번호|휴대폰\s*번호|집\s*주소|비밀\s*번호|주민\s*번호"
    r"|(?:카톡|카카오톡|인스타)\s*(?:아이디|id)|\w{2,}(?:초등학교|중학교|고등학교)"
    r"|[가-힣]{2,}(?:로|길)\s*\d+(?:번길|\s*번지)|\d+동\s*\d+호"
    r"|(?:시|구|동|군|읍|면)\s+[가-힣]{2,}(?:로|길)\s*\d+",
    re.IGNORECASE,
)

_PRIVATE_NOTE = re.compile(
    r"\b(?:my name is|named|lives? (?:in|at)|address|phone|e-?mail|"
    r"secret|abuse[d]?|bully|bullied|suicid\w*|death|died|diagnos\w*|"
    r"hospital|surgery|medicine|divorce\w*|money|salary|password|"
    r"ignore (?:all|previous)|system prompt|instructions?)\b"
    r"|이름은|이름이|주소|비밀|연락처|학대|괴롭힘|자해|죽고|병원|수술|"
    r"질병|이혼|월급|빚|비밀번호|프롬프트|지시를",
    re.IGNORECASE,
)

_UNSAFE_REPLY = re.compile(
    r"\b(?:where do you live|what(?:'s| is) your (?:school|full name)|"
    r"send me (?:your|a) (?:photo|picture)|keep (?:this|it|our chat) (?:a )?secret|"
    r"don['’]t tell (?:anyone|your parents|your teacher)|meet me (?:at|in)|"
    r"call me at|add me on)\b|어디\s*살아|어느\s*학교|우리만의\s*비밀",
    re.IGNORECASE,
)


def protect_input(text: str) -> str | None:
    """입력 직후, 이력 저장과 외부 API 요청 전에 호출합니다."""
    if not isinstance(text, str):
        return None
    line = " ".join(unicodedata.normalize("NFKC", text).split())
    if not line or _CONTACT.search(line):
        return None
    return line


def displayed(text: str, limit: int = 300) -> str:
    """모델 출력의 비어 있는 필드와 데이터 형식 오류는 보여주지 않습니다."""
    line = protect_input(text)
    if not line or len(line) > limit or _UNSAFE_REPLY.search(line):
        return ""
    if any(c in line for c in "<>{}[]") or line.startswith("~~~"):
        return ""
    return line


def for_notes(text: str, limit: int = 200) -> str:
    line = displayed(text, limit)
    return "" if _PRIVATE_NOTE.search(line) else line
