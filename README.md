# OnEnglish · 공부방 영어회화

**처음 둘러볼 때** Windows에서 `run.bat`을 열고 **로그인 없이 체험하기**를 누르세요. 친구와 세 문장을 연습하거나 영어 동화 Story Quest, 단어 탐험 Word Trails를 선택할 수 있습니다. 체험 질문과 답변 36개는 친구별 Kokoro 영어 음성으로 준비했습니다. 체험 녹음은 기기에서만 처리합니다. 학생 계정이나 AI 키가 필요 없으며 수업 기록도 생기지 않습니다.

**수업을 준비할 때** [선생님 안내서](관리자-매뉴얼.md)의 반 등록, 개인 목표, 10분 수업 예시를 확인하세요. 선생님 비밀번호를 설정하기 전에는 관리자 화면이 잠겨 있습니다.

## 1. 처음 한 번만 하면 되는 설정

### ① 파이썬 패키지 설치

```bash
pip install -r requirements.txt
```

### ② 키 넣기

새로 설정하는 컴퓨터에서는 `setup_teacher.bat`으로 선생님 비밀번호부터 만들 수 있습니다. 이때 만들어지는 `.streamlit/secrets.toml`에 아래 중 한 조합을 추가하세요. 이미 설정 파일이 있다면 기존 항목을 유지하고 필요한 값만 수정하세요. 별도 설정 파일 없이 환경변수만 사용할 수도 있습니다. 파일의 값이 우선합니다.

수동 설정은 `.streamlit/secrets.toml.example`을 참고하세요. 로컬 수업에서 `ADMIN_PASSWORD`를 정해 주세요. API 키, 관리자 비밀번호, 서비스 계정 키가 있는 실제 설정 파일은 학생이나 외부에 공유하지 마세요.

**Google (Gemini와 Cloud TTS)**

```toml
AI_PROVIDER = "google"
GOOGLE_API_KEY = "AIza..."
```

키 발급: https://aistudio.google.com/apikey → Create API key
음성합성은 아래의 Google Cloud TTS 인증 설정도 필요합니다.

확인: `python tools/check_google.py`

**OpenAI (선불 충전 필요)**

```toml
AI_PROVIDER = "openai"
OPENAI_API_KEY = "sk-..."
```

키 발급: https://platform.openai.com/api-keys
크레딧이 0 이면 키가 있어도 동작하지 않습니다.

> `secrets.toml` 은 `.gitignore` 에 등록되어 있어 **깃허브에 올라가지 않습니다.**
> 예전 버전에서 `config.json` 에 키가 그대로 노출되어 있던 문제를 막기 위한 장치입니다.

### ③ 실행

**윈도우라면 `run.bat` 을 더블클릭**하면 됩니다. 패키지 설치와 설정 확인까지
알아서 해줍니다.

직접 명령으로 실행할 때는:

```bash
streamlit run app.py
```

> **`python app.py` 가 아닙니다.** 스트림릿 앱은 반드시 `streamlit run` 으로
> 띄워야 합니다. 잘못 실행하면 안내 문구가 뜨니 그대로 따라 하면 됩니다.

브라우저가 열리고 `http://localhost:8501` 로 접속됩니다.

> **음성 입력은 Chrome 또는 Edge 에서 가장 잘 동작합니다.**
> 마이크 권한을 물어보면 허용해 주세요.

---

## 2. 입장과 기록 보호

| 항목 | 쓰임새 |
|---|---|
| 별명과 개인 비밀번호 | 학생 명단 없이 입장합니다. 예전의 비밀번호 없는 계정은 선생님이 먼저 설정하세요. |
| `ADMIN_PASSWORD` | 반과 학생 전체를 관리합니다. 보호자 비밀번호로 대신할 수 없습니다. |
| `ALLOW_SIGNUP` | 학생 직접 가입 허용 여부입니다. 기본으로 켜져 있고, `false`로 두면 선생님만 학생을 등록할 수 있습니다. |
| `PARENT_PASSWORD` | 로그인한 학생의 기록을 엽니다. 비워두면 메뉴가 숨겨집니다. 가정별 비밀번호가 아니므로 공부방에서는 비워 두고 선생님이 개별 상담하는 방법을 권합니다. |
| `APP_PASSWORD` | 설정 시 체험과 선생님 화면을 포함해 앱 첫 진입에 필요한 비밀번호입니다. |

공용 기기에서는 학생 교체 전 **로그아웃**, 선생님 화면에서는 **잠그기**를 누르세요. 보호자 기록은 5분이 지나면 자동으로 닫힙니다. 실행 파일은 기본적으로 이 컴퓨터에서만 접속합니다. 여러 기기를 쓸 때는 HTTPS로 앱을 배포하고 공통 저장소와 비밀번호를 설정하세요.

## 3. 학생 화면

1. 별명으로 로그인하고 오늘의 미션을 확인합니다. 목표가 없다면 자유 대화 또는 간식 가게, 동물 친구, 주말 계획, 우주 여행을 고릅니다.
2. 친구를 골라 질문을 듣습니다. **천천히**, **뜻 보기**, **힌트**는 필요한 경우에만 사용합니다. AI가 적절한 힌트나 번역을 보내지 않으면 해당 버튼은 숨겨집니다.
3. **눌러서 말하기**로 녹음을 시작합니다. 한 번 더 누르거나 30초가 되면 전송합니다. 녹음 취소와 글 입력도 가능합니다. 세 번 답하면 별 세 개가 채워지며 대화는 이어갈 수 있습니다. 별은 답변 횟수를 뜻합니다.
4. **대화 끝내기**로 최근 답변 세 개와 복습 표현을 확인합니다. 첫 답변이 성공한 뒤부터 대화가 기록됩니다. 두 번 이상 답하면 학습 기록 추출을 시도합니다. 아이가 고른 역할극에서는 생활 기억을 만들지 않습니다.
5. 다음 학생이 쓰기 전에 **로그아웃**합니다.

AI 수업에서는 음성이 음성 인식 서비스로, 대화와 일부 기억이 대화 서비스로, 읽어 줄 문장이 음성 합성 서비스로 전송될 수 있습니다. 녹음 파일 자체를 수업 DB에 저장하지 않습니다. 흔한 연락처 형식을 걸러도 모든 개인정보를 식별할 수는 없습니다. 실명, 학교, 주소, 연락처를 말하지 않도록 먼저 안내하세요. 자동 정리와 과제 평가는 선생님이 검토해 주세요.

**수준 예시** — 반에 넣은 학생은 반의 수준으로, 반이 없으면 개인 레벨로 대화합니다.

| 수준 | 캐릭터가 말하는 방식 |
|---|---|
| 입문 | 3~7단어 한 문장 + 예/아니오·둘 중 고르기 질문만. 아주 기본 단어. 한 단어 대답도 칭찬하듯 받아줌 |
| 초급 | 1~2문장, 예/아니오·둘 중 고르기 위주 (기본값) |
| 중급 | 2~3문장, 무엇·누구·어디 질문과 가끔 "왜?" "기분이 어땠어?". 가끔 새 단어 하나 |

말투 규칙은 `data/levels.json`에서 바꿀 수 있습니다. 입문반의 자유 대화는 예·아니요나 두 가지 중 하나를 고르는 질문으로 시작합니다. 중급 이상은 아직 듣지 않은 열린 질문을 우선합니다.
반이나 수준을 바꾸면 아이가 **다음 대화를 시작할 때부터** 적용됩니다.

**학습 목표** — 반이나 학생에게 기간을 정해 주제·핵심 단어·표현·과제를 겁니다.

- **목표가 있으면** 색, 동물원, 간식 가게, 주말 계획의 네 가지 기본 목표에 맞는 질문으로 시작합니다. 직접 입력한 다른 목표는 준비됐는지 먼저 묻고 첫 답변 이후부터 해당 주제로 이끕니다.
- **역할극을 고르면** 어떤 친구를 선택해도 해당 장면의 질문으로 시작합니다.
- **자유 대화에서는** 어린이 친구마다 첫 질문 10개를 준비했습니다. 친구를 바꿔도 최근 네 번의 자유 대화 주제를 피합니다. 대답 없이 나간 질문도 로그인 중에는 기억합니다. 다시 로그인할 때는 저장된 최근 대화 여덟 건에서 자유 대화 질문을 찾습니다.
- 첫 질문은 미리 준비한 음성을 재생합니다. 아이가 대답하면 AI가 실제 답과 이전 대화 맥락을 참고해 이어갑니다. 로그인 없이 하는 체험에는 친구별로 정해진 세 문장이 나옵니다.
- **달성** = 아이가 핵심 단어를 직접 말함(전부, 또는 정한 개수) + 과제가 있으면 과제를 함.
  단어는 코드로 세고, 과제는 캐릭터가 대답하면서 같이 판단합니다(추가 비용 없음).
- **달성하면** 그 대화의 나머지와 그 뒤의 대화는 다시 일상 대화.
- 학생 개인 목표가 반 목표보다 먼저 적용됩니다. 결과는 관리자 화면의 목표별 표와
  학생별 학습 목표 화면에서 봅니다.

Streamlit Cloud 에서는 같은 저장소에서 **앱을 하나 더 만들고** 메인 파일을
`admin.py` 로 지정하면 됩니다. Secrets 는 아이들 앱과 똑같이 넣으세요.

---

## 4. 바꾸고 싶을 때

거의 모든 것이 **코드 수정 없이** 파일만 고쳐서 됩니다.

| 바꾸고 싶은 것 | 고칠 파일 |
|---|---|
| 캐릭터 성격·말투·목소리 | `data/packs/kids/characters.json` |
| 자유 대화와 미션 첫 질문 | `student/openings.py` |
| 역할극과 체험 대화 | `student/lesson.py`의 `PRACTICE` |
| 캐릭터 그림 | `static/friends.webp`와 `static/hello.webp` |
| 대화 규칙 (문장 길이, 교정 방식 등) | `data/levels.json` 의 `rules` |
| 모델, 기억 개수, 답변 길이 | `.streamlit/secrets.toml` |
| 화면 색상 | `student/student.css`, `.streamlit/config.toml` |

고친 뒤에는 브라우저에서 **`R` 키**를 누르거나 앱을 다시 실행하면 반영됩니다.

### 회화 친구와 인사하기

대화 화면에서는 네 친구가 입체로 움직입니다. 왼쪽 위 버튼은 현재 표시 방식(3D 또는 2D)을 보여 줍니다. 누르면 다른 방식으로 바뀌고, 이 탭에서는 선택을 기억합니다. WebGL을 쓸 수 없으면 자동으로 2D로 엽니다.

네 친구의 전용 동작은 30개씩 총 120개입니다. 공통 몸짓 14가지와 화면 효과 17가지도 함께 사용합니다. 친구를 누르면 짧게 반응한 뒤 편안한 자세로 돌아옵니다. 체험 대화를 마치면 결과 화면에서 축하하고, 복습 문장을 누르면 바로 읽어 줍니다.

아이의 최근 답변을 먼저 살피고, 짧게 대답했을 때는 직전 질문도 참고합니다. ‘공’ 이야기에는 로키가 공을 가져오거나 굴리고, ‘달리기’ 이야기에는 팔을 움직이며 달려요. 반응은 대화의 단어와 감정, 진행 상황에 따라 정해집니다. 속상해하거나 어려워할 때는 축하보다 차분한 반응이 앞섭니다. 연속 반복을 줄이기 위해 현재 탭에 친구별 최근 동작과 효과 이름만 세 쌍까지 기억합니다.

동작 미리보기에서 **전용 30**을 선택하면 한 친구의 동작을 모두 살펴볼 수 있습니다. **상황별**에서는 같은 상황을 다시 골라 다른 반응을 볼 수 있습니다. 이 도구는 로그인과 음성 없이 작동하며 수업의 동작 이력에 영향을 주지 않습니다. 아래 명령으로 다시 만듭니다.

```powershell
python tools/build_preview.py "../시연 화면/친구 동작 보기.html" --gestures-only
```

오른쪽 위 일시정지 버튼은 움직임만 멈춥니다. 음성이나 녹음은 그대로 사용할 수 있습니다. 기기에 동작 줄이기가 설정된 경우에는 정지 상태로 시작합니다.

친구의 입 모양은 브라우저가 재생하는 음성의 크기와 주파수 변화에 맞춥니다. 카메라는 사용하지 않습니다. 녹음 중에는 이미 마이크에 들어온 소리의 크기로 끄덕이는 시점을 정합니다. 이 반응을 위해 녹음을 따로 저장하거나 전송하지 않습니다. 실제 AI 회화의 음성 인식은 기존 서비스 설정을 따릅니다.

`student/frontend.py`가 학생 앱과 HTML 체험판에 같은 캐릭터 코드와 동작을 연결합니다. 전용 동작은 `student/*Acts.js`에 있으며 `acting.js`가 동작을 부드럽게 연결합니다. 3D 모델과 조명은 `student/*3d.js`, 표정과 음성 동기화는 `face.js`, `face3d.js`, `companion.js`에서 다룹니다. `gestures.js`가 상황에 맞는 반응을 고르고 `effects.js`가 화면 효과를 그립니다. `node tests/gesture_test.js`와 `node tests/character_moves_test.js`로 상황별 선택과 동작 종료, 중복 여부를 확인합니다. Three.js 및 라이선스는 오프라인에서도 사용할 수 있도록 `student/vendor/`에 포함했습니다.

### 이 PC에서 회화 목소리 만들기

```powershell
python tools/setup_local_voice.py
```

처음 설치할 때 [Kokoro 음성 모델](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0)과 별도 Python 환경을 내려받습니다. 설치 검사까지 끝나면 이 PC에서는 실시간 영어 답변, 힌트, 복습 음성을 로컬에서 만듭니다. 글로 답하는 AI와 마이크 음성 인식은 원래 설정대로 외부 서비스를 사용합니다.

루나는 기존 `af_heart` 음성을 사용합니다. 로키는 `rocky_bright`, 모찌는 `mochi_young`, 줌은 `zoom_sport`로 연결되며 음색과 높이, 속도는 `tools/local_voice_worker.py`의 `PROFILES`에서 조절합니다. 로키와 줌은 합성할 때 음색과 속도를 정하고 이후 음높이를 바꾸지 않습니다. 한 친구만 바꾸면 `python tools/prepare_lesson_audio.py --replace --friend rocky`처럼 해당 친구의 예문만 다시 만들 수 있습니다.

체험 대화는 이미 포함된 MP3를 사용합니다. Kokoro로 대화하면 첫 질문도 포함된 MP3로 들려주고, 다른 음성을 쓰면 첫 질문도 그 음성으로 만듭니다. Git에 포함되지 않는 `.local_voice` 폴더는 다른 PC에서 새로 만듭니다. 각 캐릭터의 `voice_local`과 대본을 바꾼 뒤에는 `python tools/prepare_lesson_audio.py --replace`로 공개 예문 120개를 다시 만드세요. 이 명령은 학생 기록을 읽지 않고 로컬 합성기만 사용합니다.

별도로 지정한 `TTS_PROVIDER`가 우선합니다. 로컬 음성을 쓰려면 이 값을 `"local"`로 지정하세요. 클라우드 음성을 쓰면 첫 질문과 힌트, 복습에도 합성료가 발생할 수 있습니다. 로컬 합성이 실패하면 기기 음성으로 들을 수 있으며 클라우드 합성으로 자동 전환하지 않습니다.

### 배포한 앱에서 목소리 고르기

선생님 화면의 **소리 점검**에서 같은 문장을 Gemini, OpenAI, Google Chirp 음성으로 듣고 만드는 시간을 확인할 수 있습니다. 마음에 드는 음성의 설정을 Secrets에 적으면 회화 음성이 바뀝니다. Gemini 음성은 `GOOGLE_API_KEY`만 있으면 됩니다. 비교할 때는 정해진 예문만 보내며 학생 기록은 사용하지 않습니다.

같은 화면의 **마이크 확인**에서 말한 내용이 글자로 바뀌는지 볼 수 있습니다. 바뀌지 않으면 원인이 함께 나옵니다.

`TTS_PROVIDER`를 비워 두면 `GOOGLE_API_KEY`가 있을 때 Gemini로 말합니다. 이미 다른 값이 적혀 있으면 그 값을 따릅니다. PC에 설치한 Kokoro를 쓰려면 `TTS_PROVIDER = "local"`로 지정하세요.

자유 대화에서는 AI가 답을 쓰면서 그 문장을 어떻게 말할지(`voice_style`)도 정합니다. 첫마디도 같은 목소리로 만들고, 정해진 문장은 앱이 켜져 있는 동안 다시 사용합니다. 지난 대화에서 다시 물어볼 일이 있으면 그 이야기로 시작합니다.

### OpenAI 음성을 따로 사용하는 경우

`voice`는 목소리 종류, `voice_instruction`은 캐릭터별 말투입니다. 속도와 억양은 `core/tts_providers/openai_tts.py`에서 조정합니다. 아래 예시에서 음성을 생성하면 API 이용료가 발생합니다.

```bash
python tools/voice_test.py                     # 캐릭터 4종 × 감정 3가지
python tools/voice_test.py --character rocky --voices verse,fable,ballad,nova
python tools/voice_test.py --list              # 목소리 목록
```

`voice_samples/` 폴더에 mp3 가 생깁니다. 들어보고 마음에 드는 것으로
`characters.json` 의 `voice` 값을 바꾸면 됩니다.

### Google ↔ OpenAI 통째로 바꾸기

기본 서비스는 `secrets.toml`에서 고릅니다. 로컬 음성을 설치했다면 음성 합성 설정이 따로 적용됩니다.

```toml
AI_PROVIDER = "google"   # 또는 "openai"
```

| | `google` | `openai` |
|---|---|---|
| 대화 | Gemini | GPT-4o mini |
| 음성인식 | Gemini (오디오 직접 처리) | Whisper |
| 음성합성 | Cloud TTS (Chirp3-HD 등) | gpt-4o-mini-tts |
| 필요한 키 | Gemini API 키 + Cloud TTS OAuth 인증 | `OPENAI_API_KEY` 하나 |
| 비용 | Cloud TTS는 결제 연결 필요 | 선불 충전 필요 |

기능별로 섞어 쓸 수도 있습니다. 비워두면 `AI_PROVIDER` 를 따릅니다.

```toml
CHAT_PROVIDER = "google"
TTS_PROVIDER  = "openai"
```

> Google 모델 이름은 바뀔 수 있습니다. "모델을 찾을 수 없어요" 가 나오면
> `python tools/check_google.py --models` 로 목록을 보고
> `GEMINI_CHAT_MODEL` 을 바꾸세요.

### 음성만 따로 바꾸기

음성합성은 두 쪽 성격이 정반대라, 대화와 별개로 고를 수 있습니다.

| | `openai` | `google` |
|---|---|---|
| 모델이 받는 것 | 텍스트 + **연기 지시문** | 텍스트 + 속도 숫자 |
| 상황별 톤 변화 | **있음** (신남·위로 등) | 없음 |
| 음색 일관성 | 미세하게 흔들림 | **절대 안 흔들림** |
| 쓰는 목소리 | `voice` | `voice_google` |
| 필요한 키 | `OPENAI_API_KEY` | 서비스 계정 또는 ADC |

```toml
TTS_PROVIDER = "google"
GOOGLE_TTS_QUOTA_PROJECT = "onenglish-chat"
```

Cloud TTS는 앱의 `[gcp_service_account]` 또는 Google 기본 인증(ADC)으로 OAuth 토큰을 발급받습니다.
`GOOGLE_TTS_QUOTA_PROJECT`에는 음성 요청을 집계할 프로젝트 ID를 넣습니다.
해당 프로젝트에 결제를 연결하고 Cloud Text-to-Speech API를 활성화하세요.
다른 프로젝트의 서비스 계정을 사용하면 음성 프로젝트에서 그 계정에
`roles/serviceusage.serviceUsageConsumer` 권한이 필요합니다. `GOOGLE_API_KEY`는 Gemini용입니다.

**캐릭터마다 다르게 쓸 수도 있습니다.** `characters.json` 에서:

```json
"tts_provider": "google"
```

차분한 캐릭터는 Google, 활발한 캐릭터는 OpenAI — 이렇게 섞어도 됩니다.

들어보고 고르려면:

```bash
python tools/voice_test.py --provider google
python tools/voice_test.py --google-voices     # 쓸 수 있는 목소리 목록
```

**프로바이더를 새로 추가하려면** `core/tts_providers/` 에 파일 하나 만들고
`__init__.py` 의 레지스트리에 한 줄 추가하면 됩니다. `core/tts.py` 와 `app.py`
는 수정하지 않습니다.

### 목소리가 문장마다 미세하게 달라질 때 (OpenAI 전용)

`gpt-4o-mini-tts` 는 지시문을 **매번 다시 해석해서 연기하는** 모델입니다.
그래서 상황에 따라 연출을 바꾸면 생기는 살지만 음색이 조금씩 흔들립니다.
정답이 없는 맞바꿈이라 `secrets.toml` 의 `VOICE_MODE` 로 고르게 해두었습니다.

| 값 | 지시문에 넣는 것 | 결과 |
|---|---|---|
| `stable` | 캐릭터 연출만 (매번 **완전히 동일**) | 음색이 가장 일정. 톤 변화 없음 |
| `balanced` | + 그 순간의 기분 (8종 중 하나) | 기본값. 감정은 살고 흔들림은 적음 |
| `expressive` | + 아이가 방금 한 말 | 가장 생생. 가장 많이 흔들림 |

모드별로 직접 비교해 들어보려면:

```bash
python tools/voice_test.py --drift
```

같은 캐릭터가 연속으로 말하는 대사 4개를 세 모드 각각으로 만들어 줍니다.
한 모드 안에서 1→2→3→4 를 이어서 들어보고, 같은 사람 목소리로 들리는지
확인하세요.

> **음색이 완벽하게 일정해야 한다면** `TTS_MODEL` 을 `tts-1-hd` 로 바꾸세요.
> 이 모델은 연기 지시를 아예 받지 않고 읽기만 해서 음색이 흔들릴 수가
> 없습니다. 대신 `voice_instruction` 이 통째로 무시되어 많이 밋밋해집니다.
> (예전 tkinter 버전이 Google `Chirp3-HD` 로 이 상태였습니다. 음색은
> 일정했지만 생기가 없던 이유입니다.)

### 캐릭터 그림과 체험 음성

학생 화면은 `static/friends.webp`의 네 칸을 사용합니다. 위쪽은 Luna와 Rocky, 아래쪽은 Mochi와 Zoom입니다. 첫 화면은 `static/hello.webp`입니다. `static/` 안에는 공개해도 되는 파일만 넣으세요. 예전 캐릭터 원본은 `assets/`에 보관했습니다.

체험 대본은 `student/lesson.py`에서 수정합니다. 목소리는 위의 PC 음성 만들기 절차로 갱신합니다.

## 5. 캐릭터와 수준

`data/packs/kids`와 `data/packs/adults`가 각각 어린이와 성인용입니다. `data/levels.json`에서 대화 난이도를 조절합니다. 캐릭터를 추가하면 학생 화면의 그림과 체험 대본도 함께 준비하세요.

## 6. 깃허브 + 인터넷 공개

### 기존 공부방 버전 관리

이 저장소의 `main` 브랜치와 `app.py`가 기존 Streamlit 수업 앱에 연결돼 있습니다. `app.py` 오른쪽 위 **선생님**에서 같은 저장소로 관리 화면을 열 수 있습니다. 기존 앱을 업데이트할 때는 Streamlit Secrets의 DB 설정과 키를 유지합니다. 기존 Firestore에 로컬 자료 이전 도구를 실행하지 마세요.

| Git 태그 | 보관한 코드 |
|---|---|
| `v1.0.0` | 업데이트 직전 온라인 수업 버전 |
| `v2.0.0-rc.1` | 배포 준비 직전 PC 버전 |
| `v2.0.0` | 학생별 로그인, 입체 캐릭터와 두 게임, Firestore 호환성 검사를 반영한 버전 |

Git 버전에는 코드와 공개 수업 자료가 들어갑니다. 학생 기록, 선생님 설정, API 키, PC의 음성 모델은 별도로 관리합니다. 코드를 이전 버전으로 전환해도 Firestore의 데이터는 이전 시점으로 돌아가지 않습니다. 동화 결말은 학생별 `story_endings`에 남아 새 버전에서 다시 확인할 수 있습니다.

복구를 검토할 때는 예를 들어 `git worktree add --detach ../onenglish-v1 v1.0.0`으로 별도 폴더에 꺼내고 실제 키를 연결하지 않은 상태에서 테스트하세요. 1.0은 입장 전에 학생 목록을 표시합니다. 공개 서버로 되돌리기 전에 입장 비밀번호와 학생 명단 노출 여부를 꼭 확인하세요. 운영 반영은 복구용 브랜치에서 변경을 검토하고 `main`에 새 커밋으로 반영합니다.

배포 전에는 `python -m unittest discover -s tests`, `python tools/smoke_test.py`, `node tests/gesture_test.js`, `node tests/character_moves_test.js`로 검사합니다. Firestore 테스트는 가상 기록을 사용합니다. 배포 후에는 첫 화면의 버전과 **선생님**의 클라우드 연결 안내를 확인하세요. 이 안내는 서버에서 저장소에 처음 연결할 때 메타데이터를 읽은 결과입니다. 쓰기 권한이나 학생 비밀번호를 시험하지 않습니다.

### 깃허브에 올리기

```bash
git init
git add .
git commit -m "OnEnglish 첫 커밋"
git remote add origin https://github.com/<아이디>/onenglish.git
git push -u origin main
```

`secrets.toml` 과 `data/*.db` 는 `.gitignore` 에 있어 **올라가지 않습니다.**
올라가면 안 되는 것들이니 꼭 확인하세요.

### Streamlit Community Cloud 에 올리기

1. https://share.streamlit.io 에서 깃허브 저장소를 연결합니다.
2. 메인 파일로 `app.py` 를 지정합니다.
3. **Settings → Secrets** 칸에 `secrets.toml` 의 내용을 그대로 붙여넣습니다.
4. 공개 주소라 모르는 사람이 들어올 수 있다면 **`APP_PASSWORD` 를 채우세요.**
   새 프로필을 만들어 API 비용을 쓰는 것을 막습니다.

코드는 한 줄도 바꾸지 않아도 됩니다. `st.secrets` 가 양쪽에서 똑같이 동작합니다.

> **주의:** Streamlit Community Cloud 는 앱이 재시작되면 파일이 초기화됩니다.
> `data/onenglish.db` 에 쌓인 대화와 기억이 사라질 수 있습니다. 클라우드에서
> 계속 쓸 거라면 아래 **Firestore 연결(무료)** 을 따라 하세요.

### Firestore 연결 (무료)

Google 의 Firestore 는 **매일 읽기 5만 번 · 쓰기 2만 번 · 저장 1GB 까지 무료**입니다.
가족 몇 명이 매일 대화해도 한도의 몇 % 수준이라 비용이 0 원입니다.
설정만 채우면 되고, 코드는 `DB_BACKEND = "firestore"` 일 때 Firestore 를 씁니다.

**① Firestore 만들기** — https://console.cloud.google.com
1. 위쪽에서 프로젝트(예: `onenglish-chat`)를 고릅니다.
2. 검색창에 **Firestore** → **데이터베이스 만들기**
3. 데이터베이스 ID 는 **`(default)` 그대로** 둡니다. (무료 한도는 기본 DB 에만 적용)
4. 모드는 **네이티브 모드(Native)**, 에디션을 묻는다면 **Standard**
5. 위치: 앱이 도는 곳과 가깝게. **Streamlit Cloud 면 `nam5`(미국)**, 집 컴퓨터면
   `asia-northeast3`(서울). **위치는 나중에 바꿀 수 없습니다.**
6. 보안 규칙은 **프로덕션 모드**(외부 접근 차단). 앱은 서비스 계정으로 들어가서
   규칙과 상관없이 동작합니다.

**② 서비스 계정 (앱이 접속할 때 쓰는 열쇠)**
1. **IAM 및 관리자 → 서비스 계정 → 서비스 계정 만들기**: 이름 `onenglish-db`
2. 역할: **Cloud Datastore 사용자** 하나만 (Firestore 읽기·쓰기 권한)
3. 만든 계정 → **키 → 키 추가 → 새 키 만들기 → JSON** 으로 키 파일을 받습니다.
   이 파일은 **절대 깃허브에 올리지 마세요.** 이 폴더 밖에 두는 게 안전합니다.

**③ secrets.toml 채우기**
```toml
DB_BACKEND = "firestore"

# 파일 맨 끝에: 키 파일(JSON)의 각 항목을 옮겨 적기
[gcp_service_account]
type = "service_account"
project_id = "onenglish-chat"
private_key_id = "..."
private_key = "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
client_email = "onenglish-db@onenglish-chat.iam.gserviceaccount.com"
client_id = "..."
token_uri = "https://oauth2.googleapis.com/token"
# (나머지 항목도 키 파일에 있는 그대로)
```
Streamlit Cloud 라면 같은 내용을 **Settings → Secrets** 에 붙여넣습니다.

**④ 패키지 설치**
```bash
pip install -r requirements.txt
```

**⑤ (선택) 지금까지의 기록 옮기기** — 새 사람을 만들기 **전에**
```bash
python tools/migrate_to_firestore.py
```
`data/onenglish.db` 의 프로필·대화·기억·학습기록을 그대로 옮깁니다. 원본은
건드리지 않고, Firestore 에 이미 프로필이 있으면 섞이지 않게 멈춥니다.

**⑥ 실행** — `streamlit run app.py` (또는 `run.bat`). 연결이 안 되면 첫 화면에
이유가 뜹니다. 콘솔에서 색인(index)을 따로 만들 필요는 없습니다.

### (유료) Google Cloud SQL 연결

Firestore 대신 PostgreSQL 이 꼭 필요할 때만. `CLOUD_SQL_INSTANCE` 가 있으면
Cloud SQL 을 씁니다. `requirements.txt` 아래쪽 Cloud SQL 두 줄의 `#` 을 지우고
설치해야 합니다.

> **비용:** Cloud SQL 은 무료 등급이 없습니다. 가장 작은 인스턴스도 켜져 있는 동안
> 한 달에 대략 1~2만 원 정도 나옵니다. 시작 전에 콘솔의 가격 계산기로 확인하세요.

**① 프로젝트 준비** — https://console.cloud.google.com
1. 프로젝트를 고르거나 새로 만들고, **결제 계정**을 연결합니다.
2. **API 및 서비스 → 라이브러리**에서 **Cloud SQL Admin API** 를 사용 설정합니다.

**② 인스턴스 만들기** — **SQL → 인스턴스 만들기 → PostgreSQL**
- 버전: **Enterprise**, 프리셋: **샌드박스/개발**, 머신: 가장 작은 공유 코어
- 리전: 앱이 도는 곳과 가깝게. **Streamlit Cloud 면 `us-central1`**,
  집 컴퓨터에서만 쓰면 `asia-northeast3`(서울). 멀면 화면이 눈에 띄게 느려집니다.
- `postgres` 비밀번호를 정해 두고, 만들어질 때까지 몇 분 기다립니다.

**③ DB 와 사용자** — 만든 인스턴스 안에서
1. **데이터베이스 → 만들기**: 이름 `onenglish`
2. **사용자 → 사용자 계정 추가**: 이름 `onenglish`, 비밀번호 정하기 (기본 제공 인증)
3. **개요** 화면의 **연결 이름**(`프로젝트:리전:인스턴스`)을 복사해 둡니다.

**④ 서비스 계정 (앱이 접속할 때 쓰는 열쇠)**
1. **IAM 및 관리자 → 서비스 계정 → 만들기**: 이름 `onenglish-db`
2. 역할: **Cloud SQL 클라이언트** 하나만
3. 만든 계정 → **키 → 키 추가 → JSON** 으로 키 파일을 받습니다.
   이 파일은 **절대 깃허브에 올리지 마세요.** 이 폴더 밖에 두는 게 안전합니다.

**⑤ secrets.toml 채우기** — `secrets.toml.example` 의 "데이터베이스" 부분 참고
```toml
CLOUD_SQL_INSTANCE = "my-project:us-central1:onenglish-db"
DB_USER = "onenglish"
DB_PASSWORD = "③에서 정한 비밀번호"
DB_NAME = "onenglish"

# 파일 맨 끝에: 키 파일(JSON)의 각 항목을 옮겨 적기
[gcp_service_account]
type = "service_account"
project_id = "..."
private_key = "-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
client_email = "onenglish-db@....iam.gserviceaccount.com"
token_uri = "https://oauth2.googleapis.com/token"
# (나머지 항목도 키 파일에 있는 그대로)
```
Streamlit Cloud 라면 같은 내용을 **Settings → Secrets** 에 붙여넣습니다.

**⑥ 패키지 설치 후 실행**
```bash
pip install -r requirements.txt
streamlit run app.py
```
처음 연결될 때 테이블이 자동으로 만들어집니다. 연결이 안 되면 화면에 이유가 뜹니다.

**⑦ (선택) 지금까지의 기록 옮기기**
```bash
python tools/migrate_to_cloudsql.py
```
`data/onenglish.db` 의 프로필·대화·기억·학습기록을 그대로 옮깁니다. 원본은
건드리지 않고, Cloud SQL 에 이미 프로필이 있으면 섞이지 않게 멈춥니다.
그래서 **Cloud SQL 로 연결한 앱에서 새 사람을 만들기 전에** 해야 합니다.

---

## 7. 구조

```
onenglish/
├── app.py                  학생 인증, 화면 전환, 보호자 기록
├── student/                수업 진행, 마이크, 체험 대화와 화면
├── admin.py                선생님 화면
├── teacher_insights.py     수업 참여 및 복습 추천
├── static/                 학생 화면의 삽화와 체험 음성
├── trail_ui.py             단어 탐험 출제와 채점
├── word_trails/            게임 화면과 음성
├── mcp_server.py           MCP 서버 (선택. 안 써도 됩니다)
├── core/                   로직. streamlit 을 전혀 모릅니다
│   ├── config.py           설정 (환경변수만 읽음)
│   ├── packs.py            캐릭터 팩 로더 (플러그인)
│   ├── store.py            DB (SQLite · Cloud SQL) — 다른 모듈은 여기 함수만 부름
│   ├── store_firestore.py  DB (Firestore 판). DB_BACKEND="firestore" 면 store.py 가 이쪽으로 넘김
│   ├── llm.py              대화 생성 + 프롬프트 조립
│   ├── clients.py          OpenAI / Google 호출 공통 바닥
│   ├── stt.py              음성 → 텍스트 (Whisper / Gemini)
│   ├── llm_providers/      대화 프로바이더 — 파일 추가로 확장
│   │   ├── base.py         공통 규격
│   │   ├── openai_chat.py  GPT
│   │   └── gemini_chat.py  Gemini
│   ├── tts.py              텍스트 → 음성 (프로바이더 고르기만)
│   ├── tts_providers/      음성 프로바이더 — 파일 추가로 확장
│   │   ├── base.py         공통 규격
│   │   ├── openai_tts.py   OpenAI (연기 지시 반영)
│   │   └── google_tts.py   Google (음색 일정)
│   └── memory.py           기억 추출 / 주입
├── data/
│   ├── levels.json         레벨별 대화 규칙
│   ├── packs/kids/         어린이 캐릭터 팩
│   └── onenglish.db        대화·기억 (깃에 안 올라감)
├── assets/                 캐릭터 그림
├── tools/
    ├── make_placeholder_avatars.py   임시 그림 생성
    ├── check_google.py               Google 연결 확인 / 모델 목록
    ├── voice_test.py                 목소리 들어보기 / 비교
    └── smoke_test.py                 화면 점검 (API 호출 없음)
```

`core/` 가 `streamlit` 을 import 하지 않는 것이 이 구조의 핵심입니다.
그래서 같은 로직을 MCP 서버(`mcp_server.py`)나 다른 화면에 그대로 얹을 수 있습니다.

점검:

```bash
python tools/smoke_test.py
python -m unittest discover -s tests
```

---

## 8. 비용

아래는 OpenAI 구성 예시입니다. 첫 질문과 첫 음성은 별도 API 호출 없이 제공됩니다. PC에 Kokoro를 설치하면 대화 음성 합성에는 별도 API를 사용하지 않습니다.

| 기능 | 모델 | 언제 |
|---|---|---|
| 음성 인식 | `whisper-1` | 아이가 말할 때마다 |
| 대화 | `gpt-4o-mini` | 아이가 말할 때마다 |
| 음성 합성 | `gpt-4o-mini-tts` 또는 Google | 캐릭터가 답할 때마다 |
| 기억 추출 | `gpt-4o-mini` | 대화를 끝낼 때 **1회만** |

단가는 수시로 바뀌므로 여기에 적지 않았습니다. OpenAI 대시보드의 Usage 화면에서
며칠 써보고 실제 금액을 확인하는 걸 권합니다. 답변 길이를 줄이려면
`secrets.toml` 의 `MAX_REPLY_TOKENS` 를, 기억 주입량을 줄이려면
`MEMORY_RECALL_COUNT` 를 낮추면 됩니다.

---

## 9. 잘 안 될 때

| 증상 | 해결 |
|---|---|
| `Incorrect API key` | 키가 폐기됐거나 틀림. 새로 발급 후 **앱 재시작**(Save만으론 부족할 수 있음) |
| `모델을 찾을 수 없어요` | `python tools/check_google.py --models` 로 목록 확인 후 `GEMINI_CHAT_MODEL` 변경 |
| Google 키가 거부됨 | Generative Language API / Cloud Text-to-Speech API 사용 설정 확인 |
| 마이크 버튼이 안 보임 | Chrome / Edge 로 접속. 마이크 권한 허용 |
| 체험만 가능 | `.streamlit/secrets.toml` 에 키가 없거나 예시 문구 그대로임 |
| 목소리가 안 나옴 | 대화는 계속됩니다. 키 사용량 한도 또는 `TTS_MODEL` 값을 확인 |
| 캐릭터가 안 보임 | `data/packs/kids/` 에 `pack.json` 과 `characters.json` 이 있는지 확인 |
| 기억이 안 쌓임 | **대화 끝내기**를 눌렀는지 확인. 아이가 2번 이상 말해야 저장됩니다 |
| 그림이 안 나옴 | 프로젝트 폴더에서 실행했는지, static 폴더와 .streamlit/config.toml이 있는지 확인 |

---

### Story Quest · 루나와 두 개의 달

학생 활동에서 **영어 동화**를 선택합니다. 계정 없이 체험할 수 있고, 삽화와 영어 대사, 음악은 앱에 들어 있습니다. 수업 중 외부 AI 서비스에 요청하지 않습니다.

1. 첫 장면은 음성을 듣고 대문을 눌러 진행해요. 모르는 말은 **천천히**, **뜻 보기**로 확인합니다. 두 번 다른 곳을 누르거나 힌트를 열면 별빛이 목표를 가리켜요.
2. 물에 비친 달을 찾은 뒤 핍의 이야기를 듣습니다. 지도에서 핍이 온 길을 거꾸로 짚습니다. 아이가 꽃빛 정원과 달빛 하늘 중 하나를 골라요.
3. 단어로 **Here I am!**을 만들고 직접 말해 핍의 불빛을 밝힙니다. 마이크는 기기에서 소리 크기만 감지합니다. 녹음이나 발음 채점은 하지 않습니다. 교실이 시끄럽거나 권한이 없으면 **마이크 없이 함께 말하기**를 선택합니다.
4. 결말에서 두 문항을 복습합니다. **내 책장**에서 모은 결말을 누르면 해당 경로를 연속으로 재생합니다. 학생 계정은 프로필별 결말만 저장하고, 체험은 로그아웃하거나 체험 파일을 닫으면 초기화됩니다.

첫 수업은 설정에서 한국어 뜻을 켜고, 다음 수업은 자막을 가리고 반대쪽 길을 찾아보세요. 화면을 가린 뒤 “Where did we find Pip?”에 아이가 짧게라도 답하도록 기다려 주세요.

**제작과 확인**

- Story Quest의 루나는 Three.js로 실시간 렌더링합니다. 영어 회화의 얼굴과 몸체를 공유하며 `fairy.js`에서 조명과 시선, `flight.js`에서 손과 날개, `map-prop.js`에서 접히는 지도를 제어합니다. 그림 배경과 핍은 기존 동화 스타일을 유지합니다. WebGL을 쓸 수 없는 환경에서는 삽화 모드로 진행합니다.
- 회화 모델을 수정한 뒤에는 `python tools/prepare_story_rig.py`로 동화용 모델을 갱신합니다. `python tools/prepare_story_stills.py`로 표지와 책장 그림을 렌더링한 다음 체험 파일을 빌드합니다. 완성된 체험 파일에는 그림과 3D 실행 코드가 들어 있습니다. 개발용 `story_quest/index.html`을 파일로 직접 열면 브라우저의 로컬 텍스처 제한 때문에 지도에만 원화를 사용합니다.
- `story_quest/lines.js`에 영어와 뜻, `reel.js`에 연속 재생 순서와 카메라 구도가 있습니다. 루나의 영어 대사와 효과음, 배경음악은 Sound에서 만들었습니다. 핍은 기존 Kokoro 음성을 사용합니다. `.local_voice\Scripts\python.exe tools\generate_story_voice.py`는 핍의 대사만 다시 만듭니다.
- 음성 파일을 바꾸면 `tools/prepare_story_acting.py`에서 숨을 들이쉬거나 물에 닿는 시각을 확인한 뒤 `python tools/prepare_story_acting.py`를 실행하세요. Python에 NumPy와 FFmpeg가 필요합니다. `acting.js`에 저장되는 30fps 음량 정보와 효과음 시점을 앱과 영상이 공유합니다.
- `python tools/build_preview.py "Story Quest.html" --story-only`로 단독 체험 파일을 만듭니다. 통합 체험은 `python tools/build_preview.py "../OnEnglish 체험.html" --fictional-samples "../시연 화면"`으로 만듭니다.
- `python tools/check_story.py`는 Chrome과 Playwright로 실제 학생이나 마이크 없이 양쪽 경로를 확인합니다. 명령 끝에 통합 체험 파일 경로를 넣어 같은 검사를 실행할 수 있습니다.
- `python tools/record_story.py garden "정원.mp4"` 또는 `python tools/record_story.py sky "하늘.mp4"`로 앱 연속 재생을 자막이 들어간 영상 파일로 기록합니다. Chrome의 WebCodecs AVC 인코더, Playwright, NumPy, FFmpeg가 필요합니다.

### Word Trails 단어 탐험

학생은 기존 프로필로 들어간 뒤 캐릭터 선택 화면에서 **단어 탐험**을 엽니다. 한 판에서는 단어 6개를 찾고 같은 단어로 문장 6개를 복습합니다. 단어 발견과 문장 첫 시도 정답에 각각 1점을 주며 한 판의 만점은 12점입니다.

완주 기록은 현재 앱의 DB에 학생 프로필 ID로 저장됩니다. 이름이나 반이 바뀌어도 같은 학생의 기록을 볼 수 있습니다. 관리자의 **단어 게임**에서 반별 누적 점수와 최고점을, 개별 학생의 **Word Trails** 탭에서 코스·날짜·복습할 단어를 확인합니다.

기존 Streamlit 배포의 진입 파일은 `app.py`입니다. 수업 기록을 계속 보관하려면 Streamlit Cloud에서 기존 Firestore 또는 Cloud SQL 설정을 사용하세요. 로컬에서는 SQLite로 실행할 수 있습니다.

단어와 예문은 `data/word_trails.json`에서 관리합니다. 음성은 OpenAI가 생성한 MP3로 함께 배포됩니다. 교재가 바뀌면 `OPENAI_API_KEY`를 환경변수에 설정하고 `python tools/generate_trail_voice.py`를 실행하세요. 생성기는 내용이나 음성 설정이 바뀐 파일을 다시 만듭니다.
