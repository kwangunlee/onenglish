"""First-run setup for a local teacher. Never replaces an existing settings file."""
import json
import os
from getpass import getpass
from pathlib import Path

DESTINATION = Path(__file__).resolve().parents[1] / ".streamlit" / "secrets.toml"


def create_settings(path: Path, password: str) -> None:
    if len(password.strip()) < 10 or password.strip() != password:
        raise ValueError("앞뒤 공백 없이 10자 이상으로 입력해 주세요.")
    path.parent.mkdir(exist_ok=True)
    with path.open("x", encoding="utf-8") as out:
        out.write("# 이 파일은 공유하지 마세요.\n")
        out.write("ADMIN_PASSWORD = " + json.dumps(password, ensure_ascii=False) + "\n")
        out.write("ALLOW_SIGNUP = false\n")


def main():
    print("OnEnglish · 공부방 선생님 설정\n")
    if DESTINATION.exists():
        print("기존 설정 파일을 유지했어요. .streamlit/secrets.toml에서 ADMIN_PASSWORD를 확인하세요.")
        return
    if os.getenv("ADMIN_PASSWORD"):
        print("이 컴퓨터에는 이미 ADMIN_PASSWORD 환경변수가 있어요. 기존 설정으로 입장하세요.")
        return
    print("선생님 전용 비밀번호를 정하면 학생 직접 가입이 닫혀요.")
    print("비밀번호는 이 컴퓨터의 .streamlit/secrets.toml에 저장돼요.")
    print("학생이 이 파일을 열 수 없는 선생님 계정에서만 설정하세요.")
    print("입력한 내용은 화면에 나타나지 않아요. 취소하려면 Ctrl+C를 누르세요.\n")
    password = getpass("새 비밀번호 (10자 이상) > ")
    if password != getpass("다시 입력 > "):
        print("두 입력이 달라서 저장하지 않았어요.")
        return
    if password in (os.getenv("PARENT_PASSWORD"), os.getenv("APP_PASSWORD")):
        print("보호자나 학생과 다른 비밀번호를 사용하세요.")
        return
    try:
        create_settings(DESTINATION, password)
    except (OSError, ValueError) as e:
        print("저장하지 못했어요.", e)
        return
    print("설정을 마쳤어요. 실행 중인 앱을 닫고 run.bat을 다시 여세요.")
    print("선생님 → 반 관리 → 학생 관리 순으로 수업을 준비하세요.")
    print("실시간 AI 회화에는 별도의 API 연결이 필요해요.")


if __name__ == "__main__":
    try:
        main()
    except (KeyboardInterrupt, EOFError):
        print("\n설정을 취소했어요.")
