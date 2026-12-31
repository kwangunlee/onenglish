"""Build an offline guest-only HTML. Takes optional screenshots made with fictional data."""
import argparse
import base64
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from student import lesson  # noqa: E402
from student.frontend import character_script, student_script  # noqa: E402


MEDIA = {".webp": "image/webp", ".mp3": "audio/mpeg", ".png": "image/png",
         ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".mp4": "video/mp4",
         ".webm": "video/webm", ".wav": "audio/wav", ".ogg": "audio/ogg"}


def uri(path):
    return "data:" + MEDIA[path.suffix.lower()] + ";base64," + base64.b64encode(path.read_bytes()).decode()


def js(value):
    return json.dumps(value, ensure_ascii=False).replace("<", "\\u003c")


def story_page():
    """Bundle the same chapter as Streamlit without duplicating media in the iframe."""
    folder = ROOT / "story_quest"
    template = (folder / "index.html").read_text("utf8")
    css = (folder / "style.css").read_text("utf8")
    template = template.replace('<link rel="stylesheet" href="style.css">', "<style>" + css + "</style>")
    source = re.compile(r'<script defer src="([\w.-]+\.js)"></script>')
    scripts = ["window.storyAsset = path => parent.storyAsset(path)"]
    scripts += [(folder / name).read_text("utf8") for name in source.findall(template)]
    if len(scripts) == 1:
        raise ValueError("Story Quest script tags could not be bundled")
    template = source.sub("", template).replace(
        "</body>", "<script>" + "\n;\n".join(scripts) + "</script></body>"
    )
    assets = {f.relative_to(folder).as_posix(): uri(f)
              for directory in ("art", "audio", "video")
              for f in sorted((folder / directory).rglob("*"))
              if f.is_file() and f.suffix.lower() in MEDIA}
    return template, assets


def standalone_story(output):
    doc, assets = story_page()
    doc = doc.replace("window.storyAsset = path => parent.storyAsset(path)",
                      "const storyMedia = " + js(assets) + "; window.storyAsset = path => storyMedia[path]")
    output.write_text(doc, encoding="utf8")


def game_page():
    folder = ROOT / "word_trails"
    template = (folder / "index.html").read_text("utf8")
    template = template.replace('src="onenglish-bulb.webp"', 'src="' + uri(folder / "onenglish-bulb.webp") + '"')
    template = re.sub(r'<script defer src="[^"]+"></script>', "", template)
    style = (folder / "style.css").read_text("utf8")
    template = template.replace('<link rel="stylesheet" href="style.css">', "<style>"+style+"</style>")
    scripts = (folder / "landscape.js").read_text("utf8")
    scripts += """
const demo=true, stamps=[], plans=[], pendingResult=null
const trails=parent.courseData()
let review=[]
function plan(i){
  const pool=trails[i].entries.map(e=>e[0])
  const focus=review.filter(w=>pool.includes(w)).slice(0,3)
  const words=shuffle([...focus,...shuffle(pool.filter(w=>!focus.includes(w)))].slice(0,6))
  plans[i]={id:Math.random(),options:Object.fromEntries(words.map(
    word=>[word,shuffle([word,...shuffle(words.filter(w=>w!==word)).slice(0,2)])]
  ))}
}
function sendResult(s,i){
  if(!stamps.includes(i))stamps.push(i)
  review=review.filter(w=>!(w in s.attempts))
  Object.entries(s.attempts).forEach(([w,a])=>{if(a.length>1)review.unshift(w)})
  updateStamps()
  plan(i)
}
function connectGame(){trails.forEach((t,i)=>plan(i));openTrail(0)}
"""
    scripts += (folder / "game.js").read_text("utf8").replace("new Audio(path)", "new Audio(parent.gameAudio(path))")
    return template.replace("</body>", "<script>" + scripts + "</script></body>")


def build_gestures(out):
    source = (ROOT / "tools/preview_acts.html").read_text("utf8")
    resources = {"FRIENDS": uri(ROOT / "static/friends.webp"),
                 "BULB": uri(ROOT / "assets/onenglish-bulb.webp"),
                 "SCRIPTS": character_script()}
    result = re.sub(r"@@([A-Z]+)@@", lambda match: resources[match[1]], source)
    out.write_text(result, encoding="utf8")


def build(out, samples):
    static = ROOT / "static"
    folder = ROOT / "word_trails"
    css = (ROOT / "student/student.css").read_text("utf8")
    bulb = uri(ROOT / "assets/onenglish-bulb.webp")
    css = css.replace("BULB_IMAGE", bulb)
    for name in ("hello", "friends"):
        css = css.replace("./app/static/"+name+".webp", uri(static / (name+".webp")))
    student = student_script()
    student = student.replace("export default function(", "function mount(")
    clips = {f.stem: uri(f) for f in sorted((static / "practice").glob("*.mp3"))}
    voices = {f.relative_to(folder).as_posix(): uri(f) for f in sorted((folder / "voice").rglob("*.mp3"))}
    guests = lesson.dashboard(None)
    scenes = {f["id"]: lesson.start(None, f["id"], "") for f in guests["friends"]}
    pages = []
    if samples:
        for name, title, body in [
            ("힌트", "첫마디가 막힐 때", "친구의 말을 천천히 듣고 뜻을 확인해요. 아이가 대답을 떠올리기 어려워할 때만 힌트 두 개를 열어 주세요."),
            ("마무리", "내가 한 말로 마무리", "오늘 답한 문장 하나를 골라 한 번 더 말해요. 별 세 개는 대답한 횟수예요. 발음이나 실력 점수로 쓰지 않아요."),
            ("선생님", "다음 수업 준비", "반별 참여와 목표를 보고 다음에 건넬 질문을 골라요. 단어 탐험에서 놓친 단어로 개인 회화 목표도 만들 수 있어요."),
        ]:
            pages.append(dict(title=title, body=body, src=uri(samples / (name+".png"))))
    template = (ROOT / "tools/preview.html").read_text("utf8")
    story, media = story_page()
    blocks = {"STUDENT":student, "STYLE":js(css), "CLIPS":js(clips), "VOICES":js(voices),
              "GUESTS":js(guests), "SCENES":js(scenes), "GAME":js(game_page()),
              "STORY":js(story), "MEDIA":js(media),
              "COURSES":js(json.loads((ROOT / "data/word_trails.json").read_text("utf8"))),
              "PAGES":js(pages), "BULB":bulb}
    result = re.sub(r"@@([A-Z]+)@@", lambda m: blocks[m[1]], template)
    out.write_text(result, encoding="utf8")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    parser.add_argument("--fictional-samples", type=Path)
    variant = parser.add_mutually_exclusive_group()
    variant.add_argument("--story-only", action="store_true")
    variant.add_argument("--gestures-only", action="store_true")
    args = parser.parse_args()
    if args.gestures_only:
        build_gestures(args.output)
    elif args.story_only:
        standalone_story(args.output)
    else:
        build(args.output, args.fictional_samples)
