# Claude Office

Claude Code가 지금 뭘 하고 있는지 **3D 사무실**로 실시간으로 보여주는 로컬 대시보드입니다.

- `~/.claude/projects/**/*.jsonl`(Claude Code 세션 기록)을 tail 해서 SSE(`/events`)로 브라우저에 보냅니다.
- Claude Code 자체는 건드리지 않고, **토큰을 전혀 쓰지 않습니다.**
- 서버는 파이썬 표준 라이브러리만 씁니다. 화면은 three.js(WebGL)이며 `vendor/` · `assets/` 에 함께 들어 있어 인터넷 없이도 돌아갑니다.

## 실행

```bash
python office.py              # http://127.0.0.1:8765 자동으로 열림
python office.py --demo       # Claude Code 없이 가짜 세션으로 미리보기
python office.py --port 9000 --no-browser
python office.py --root D:/somewhere/.claude/projects --user VSM
```

환경 변수: `CLAUDE_PROJECTS`(세션 기록 폴더), `OFFICE_PORT`(포트)

## 어디서 무엇을 하나

| 구역 | 도구 | 의미 |
| --- | --- | --- |
| 자료실 | Read · Glob · Grep · LS | 파일 읽기 · 검색 |
| 개발실 | Edit · Write · MultiEdit · NotebookEdit | 코드 작성 · 수정 |
| 서버실 | Bash · BashOutput · KillShell | 명령 실행 · git |
| 정보검색실 | WebSearch · WebFetch · `mcp__*` | 웹 · 외부 도구 |
| 회의실 | TodoWrite · Task* · 계획 모드 · Skill | 계획 · 할 일 · 스킬 |
| 내 자리 | AskUserQuestion · Task/Agent · 답변 | 질문 · 에이전트 호출 · 보고 |
| 라운지 · 탕비실 | 응답 끝 · 한동안 조용함 | 휴식 · 다음 지시 대기 |
| 엘리베이터 홀 | — | 서브에이전트 출퇴근 |

- 도구 결과를 기다리거나 생각 중이면 그 자리에서 **💭 고민 중**(횟수 표시), 도구가 오류를 내면 **😣 막힘**
  - 15초 넘게 고민하거나, 한 세션에서 셋 이상이 함께 고민하면 회의실로 모여서 고민합니다
- 자리는 방에 들어올 때 빈자리 중에서 무작위로 받고, 그 방에 있는 동안은 같은 자리를 지킵니다
- 서브에이전트는 Task를 맡길 때 쓴 타입·설명으로 이름이 붙습니다 (예: `범용 · T-013 부속 작업`, `탐색 · API 호출부 탐색`)
- **지휘선**: 일을 맡긴 사람과 맡은 서브에이전트를 점선으로 잇고, 점선이 일이 가는 쪽으로 흐릅니다
  - 막 맡았을 때 `📋 지시 받음`(📋 가 맡긴 사람 → 맡은 사람으로 이동), 끝나면 내 자리로 와서 `📨 보고`(📨 가 거꾸로 이동)한 뒤 퇴근
  - 여럿에게 맡기고 기다리면 맡긴 사람 위에 `📋 N명에게 맡기고 기다리는 중`
  - 에이전트끼리 `SendMessage` 를 보내면 받는 사람까지 분홍 점선과 💬
  - 오른쪽 사람 목록에 `↳ Claude 지시` 로 누구 지시인지 표시
- 왼쪽 **층별 안내**: 프로젝트마다 한 층, 층 안에 최근 3일 세션 목록
  - 프로젝트 = git 저장소 본 폴더, 저장소가 아니면 `.claude` · `CLAUDE.md` 가 있는 가장 바깥 폴더(홈 폴더 아래)
  - 다른 세션 폴더 안쪽에서 연 세션, 같은 저장소의 worktree(`.claude/worktrees/…` 등), 같은 저장소의 클라우드 세션(제목 앞 ☁)도 그 층에 모입니다
  - 세션은 처음 연 폴더로 층이 정해져, 도중에 하위 폴더로 `cd` 해도 옮기지 않습니다
- 오른쪽 **사무실 사람들**에서 직원을 누르면 카메라가 따라갑니다
- 오른쪽 아래 **테마** 버튼 3개는 각각 켜고 끌 수 있고, 함께 켜도 됩니다 (마지막 선택은 브라우저에 기억)
  - 🪵 **목재**: 호두나무 바닥 · 벽 아래 나무 판넬 · 나무 살 칸막이. 개발실이 긴 원목 벤치 책상 하나로 바뀌고, 회의실은 원탁 + 나무 의자 8개, 라운지는 긴 식탁과 벤치가 있는 카페테리아, 엘리베이터 홀에 코트걸이
  - 🛋️ **안락**: 늦은 오후 햇살 · 커튼 · 화분 벽 · 액자. 회의실은 소파와 안락의자를 러그 위에 둘러 놓은 거실, 자료실은 독서 의자와 스탠드, 개발실은 두 덩어리 섬(pod) 책상, 라운지는 불이 일렁이는 벽난로 앞 소파
  - 🎄 **크리스마스**: 복도에 트리와 둘레를 도는 기차 · 선물 상자, 벽 위 갈란드 전구가 깜빡이고, 창밖엔 눈 내리는 마당(눈사람 · 순록 썰매 · 눈 덮인 나무 · 가로등), 회의실 케이크, 모두 산타 모자 (안락과 함께 켜면 벽난로에 양말)
  - 안락이 가장 우선이고 그다음 목재입니다 (둘 다 켜면 배치는 안락, 크리스마스는 어느 쪽 위에도 얹힘)
- 오른쪽 아래 **✨**: 가구가 바닥 · 벽과 닿는 곳의 부드러운 그늘(AO)과 계단 현상 줄이기. 컴퓨터가 버거워하면(프레임이 느리면) 스스로 꺼지고, 다시 누르면 켜집니다
- 오른쪽 아래 버튼으로 **사람 / 마스코트(Clawd)** 모드 전환 — 마스코트 모드에서 Claude와 서브에이전트는 Claude Code 마스코트 Clawd로 바뀌고(서브에이전트는 조금 작고 머리에 색 명찰), '나'는 사람 그대로
  - Clawd는 몸이 커서 의자에 앉지 않고, 가구·벽과 겹치지 않는 자리에 서서 일합니다(그 자리 의자는 치움)
  - 일할 땐 가구 쪽을, 고민할 땐 두리번, 막히면 이쪽을, 보고할 땐 나를, 라운지에선 서로를 봅니다
- 햇빛은 개발실 창문으로 들어와 그림자가 창문 반대쪽으로 집니다. 라운지·탕비실은 벽 없이 트여 있습니다
- 개발실은 넓은 책상 8개에 자리마다 다른 듀얼·트리플 모니터 구성(세로 모니터, 위아래 쌓기, 감싸는 배치, 백라이트)과 소품

## 조작

드래그로 이동, 휠·핀치로 확대/축소, ⌂ 버튼으로 처음 시점.

## Claude Code mod 로 자동 실행

이 저장소는 그대로 Claude Code mod `agent-office`이기도 합니다. 설치하면 Claude Code 세션을 시작할 때 이 3D 사무실(`office.py`)을 백그라운드로 띄우고 브라우저에 엽니다. 다른 세션이 이미 띄웠으면 그것을 같이 쓰고, 그 세션이 끝나 꺼지면 30초 안에 이어서 띄웁니다.

```
/plugin install agent-office --marketplace menonng/claudeoffice
```

- 채팅 옆 **Claude Office** 패널: 3D 사무실 주소와 상태, 지금 일하는 사람(방 · 하는 일), 최근 활동 4줄 (글자만)
- `/office`: 패널을 열고 3D 사무실을 브라우저에 다시 엶 (데스크톱 앱에서는 앱의 브라우저 창에 주소를 넣어 채팅 옆에 둘 수 있음)
- 파이썬(`python3` · `python` · `py` 중 있는 것)이 필요합니다. 클라우드 세션에서는 `/office` 가 아래 **웹 사무실** 링크를 줍니다
- **자동 업데이트**: 이 마켓플레이스는 기본으로 꺼져 있습니다. `/plugin` → **Marketplaces** → `office-mods` → auto-update 를 켜면 새 버전이 나왔을 때 알아서 받고, `/reload-plugins` 나 다음 실행 때 적용됩니다
  - 지금 바로 올리기: `claude plugin marketplace update office-mods` 후 `claude plugin update agent-office@office-mods`
- 패널 안에 3D 를 그대로 넣지 않는 이유: mod 패널은 스크립트를 실행하지 않아 WebGL 을 그릴 수 없습니다

## 클라우드 세션도 보기 (선택)

claude.ai/code 의 클라우드 세션은 기록이 클라우드에 있어 그대로는 안 보입니다. 클라우드 세션의 mod 가 상태(누가 · 어느 방 · 무엇을, 짧은 한 줄)를 **Firebase 실시간 DB** 로 올리고, 그것을 두 곳에서 실시간으로 볼 수 있습니다. 파일 내용은 보내지 않습니다.

- **웹 사무실** (설치 없음): 클라우드 세션에서 `/office` 를 치면 `https://menonng.github.io/claudeOffice/#relay=…` 링크가 나옵니다. 브라우저 · 휴대폰 어디서 열어도 3D 사무실이 뜨고 클라우드 세션들이 보입니다. 채팅 옆 패널의 **🔗 3D 사무실 열기** 도 같은 링크
  - 링크 `#` 뒤에 중계 주소(비밀 키 포함)가 들어 있으니 남에게 보내지 마세요. 한 번 열면 그 브라우저에 기억되고 주소창에서는 지워집니다 (화면 오른쪽 정보의 **바꾸기** 로 지움)
  - `#` 뒤는 서버로 보내지지 않아 GitHub Pages 에는 키가 남지 않고, 브라우저가 Firebase 에 바로 접속합니다
  - 직접 올린 사본을 쓰려면 클라우드 환경 변수 `OFFICE_VIEWER` 에 그 주소를 넣으세요
- **내 컴퓨터의 `office.py`**: 아래 3번처럼 `OFFICE_RELAY` 를 넣어 두면 로컬 세션과 함께 같은 저장소 층에 **☁ 세션**으로 보입니다

1. **Firebase 실시간 DB 만들기 (무료)**
   - https://console.firebase.google.com → 프로젝트 추가
   - 빌드 → Realtime Database → 데이터베이스 만들기 → 위치(예: 싱가포르) → 잠금 모드로 시작
   - 규칙 탭에 아래를 붙여 넣고 게시: 24자 이상 비밀 키 아래만 읽고 쓸 수 있고, 맨 위 목록은 아무도 못 봄
     ```json
     { "rules": { "$key": { ".read": "$key.length >= 24", ".write": "$key.length >= 24" } } }
     ```
   - 데이터 탭 위의 DB 주소를 복사 (예: `https://내프로젝트-default-rtdb.asia-southeast1.firebasedatabase.app`)
2. **중계 주소 만들기**: `python office.py --new-relay-key` 로 비밀 키를 만들고, `DB 주소/비밀 키` 를 중계 주소로 씀
   (예: `https://내프로젝트-default-rtdb.asia-southeast1.firebasedatabase.app/Xq3...`)
3. **내 컴퓨터**: 환경 변수 `OFFICE_RELAY` 에 중계 주소를 넣고 Claude Code 를 다시 시작
   (Windows: `setx OFFICE_RELAY "중계 주소"` 후 새 창 · 앱 재시작. 또는 `python office.py --relay 중계 주소`)
4. **클라우드 환경** (claude.ai/code 세션 제목의 환경 메뉴 → 편집)
   - 환경 변수: `OFFICE_RELAY=중계 주소`
   - 네트워크: 허용 도메인에 DB 주소의 호스트 (예: `내프로젝트-default-rtdb.asia-southeast1.firebasedatabase.app`)
5. **클라우드 세션에서 mod 켜기**
   - **모든 저장소에서 기본으로** (권장): 클라우드 환경의 설정 스크립트에 아래 두 줄. 세션을 시작할 때마다 mod 를 받아 켭니다
     ```bash
     claude plugin marketplace add menonng/claudeOffice || true
     claude plugin install agent-office@office-mods || true
     ```
   - **저장소 하나만**: 그 저장소의 `.claude/settings.json` 에 추가하고 커밋
   ```json
   {
     "extraKnownMarketplaces": { "office-mods": { "source": { "source": "github", "repo": "menonng/claudeOffice" }, "autoUpdate": true } },
     "enabledPlugins": { "agent-office@office-mods": true }
   }
   ```
   이 저장소가 비공개면 클라우드 세션이 받아오지 못하니, 공개로 바꾸거나 클라우드 환경이 이 저장소에 접근할 수 있어야 합니다.

클라우드 세션 패널 맨 위에 `☁ 클라우드 → 3D 사무실 보내는 중` 이 뜨면 연결된 것입니다. 못 보내면 그 아래 줄에 이유가 나옵니다.

## 파일

```
office.py              서버 (tail + SSE, 클라우드 세션 중계 받기)
office.html            3D 화면 (office.py 없이 웹 사무실로도 동작)
index.html · .nojekyll GitHub Pages 입구 (office.html 로 넘김)
vendor/three.*.js      three.js r186 (MIT, vendor/three-LICENSE.txt)
vendor/jsm/            three.js 애드온: GLTFLoader · GTAO · RoomEnvironment 등 (MIT)
assets/models/         테마 가구 모델 (CC0): Kenney Furniture · Holiday Kit, KayKit Furniture Bits (Kay Lousberg)
.claude-plugin/        mod 매니페스트(plugin.json)와 마켓플레이스(marketplace.json)
hooks/register.tsx     mod: 3D 사무실 자동 실행, 세션 이벤트로 상태 패널
hooks/office.ts        mod: 도구 → 구역 매핑 (office.py 와 같은 규칙)
hooks/office.test.tsx  mod 테스트 (claude plugin test .)
types/index.d.ts       mod 의 $.state 계약
```

## 만든 재료

- [three.js](https://threejs.org) r186 과 애드온 (MIT)
- [Kenney](https://kenney.nl) Furniture Kit · Holiday Kit (CC0)
- [KayKit](https://kaylousberg.com) Furniture Bits by Kay Lousberg (CC0)
