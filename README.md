# 📊 AI Asset Optimizer

**AI Asset Optimizer**는 Git 저장소 내에 포함된 빌드/프로젝트 에셋(이미지, 음원, Spine 관련 텍스처 등)을 분석하고, 사용자가 원하는 목표 용량에 맞추어 로컬 규칙 기반 최적화 전략 제안 및 실제 정밀 압축을 수행하는 MVP 프로토타입 도구입니다.

Electron 데스크톱 어플리케이션의 아키텍처(IPC 통신 구조)를 모방하여, 브라우저 환경에서도 Node.js 풀스택 연동을 통해 원격 서버 혹은 가상 Sandbox 저장소 상에서 완벽히 에셋을 스캔, 백업, 압축, 보고서 생성할 수 있도록 **IPC REST Bridge Simulator**로 고도화 설계되었습니다.

---

## 🚀 Key Features (주요 기능)

1. **자동 파일 스캔 및 분류**:
   - 지정된 디렉토리 내 에셋을 재귀 탐색하여 이미지, 음원, Spine 파일로 정밀 분류합니다.
   - 확장자 분석 및 실시간 파일 치수(Width, Height), 오디오 비트레이트 등의 메타데이터를 정밀 획득합니다.
2. **Spine 아틀라스 종속성 연계 추적**:
   - `.atlas` 파일을 직접 읽은 뒤, 연계 이미지(`goblin_atlas.png` 등)가 최적화 시 흔들리지 않도록 식별 및 High Risk 보존 경고를 설정합니다.
3. **로컬 규칙 기반 압축 전략**:
   - 파일 확장자, 용량, 이미지 해상도, 오디오 형식, Spine 연계 여부를 기준으로 안전한 파일 최적화 우선순위, 추천 품질 설정, 예상 절감 수치를 계산합니다.
   - 외부 API 키가 필요 없으며, 에셋 메타데이터를 외부 서비스로 전송하지 않습니다.
4. **안전성 제일 안전 가이드 백업 정책**:
   - 최적화 작업이 수행되는 모든 개별 대상 파일은 `.asset-optimizer-backup` 폴더 하에 원래 경로를 완전히 유지하며 백업됩니다. 실패 시 절대 에러를 방지하고 자동 롤백됩니다.
5. **실시간 Git Tree 연동 및 Diffs**:
   - `simple-git` 인터프리터를 통해, 압축 연산 후 저장소 내부의 변동량(insertions, deletions, diffs code)을 전폭적으로 관찰하고 체크할 수 있습니다.

---

## 🛠️ Tech Stack (기술 스택)

- **Frontend**: React 19, Vite 6, Tailwind CSS v4, Lucide Icons, Modern Glassmorphic Dark UI
- **Backend / Main-IPC**: Express 4, Node.js FS/Path APIs, Simple-Git, Sharp (이미지 압축엔진)
- **Analysis Core**: 로컬 규칙 기반 에셋 분석기

---

## 📦 Installation & Setup (설치 및 개발 사양)

### 1. 환경 변수 설정 (`.env`)
별도 API 키나 토큰이 필요 없습니다. `.env.example`은 PRISM/환경 호환성을 위해 빈 안내 파일로 유지합니다.

### 2. 패키지 설치
```bash
npm install
```

### 3. 개발 서버 실행 (React + Express Full-Stack)
```bash
# tsx 기반으로 backend 및 Vite 미들웨어 서빙을 기동합니다.
npm run dev
```
로컬 호스트 `http://localhost:3000` 상에서 풀스택 어플리케이션이 완벽하게 가동됩니다.

### 4. 프로덕션 빌드 & 실행
```bash
# 프론트엔드 정적 빌드 및 백엔드 Node TS server를 esbuild로 CJS 단일 번들 파일로 축약 컴파일합니다.
npm run build

# 빌드된 서버를 node 환경에서 시작합니다.
npm run start
```

---

## 📂 Project Structure (프로젝트 구조)

```text
src/
  ├── main/                  # Node.js Backend & Services (Electron Main 기여)
  │    ├── services/
  │    │    ├── assetScanner.ts    # 재귀 스캔 및 에셋 분류
  │    │    ├── localAssetAnalyzer.ts  # 로컬 규칙 기반 최적화 추천
  │    │    ├── imageOptimizer.ts  # sharp 라이브러리 가용 압축
  │    │    ├── audioOptimizer.ts  # 오디오 비트레이트 조율 / ffmpgeg fallback
  │    │    ├── spineAnalyzer.ts   # .atlas 파싱 및 리스너
  │    │    ├── gitService.ts      # simple-git 커밋/상태 추적
  │    │    ├── reportService.ts   # Markdown & JSON 보고서 생성기
  │    │    └── demoGenerator.ts   # Frictionless 온보딩용 테스트 에셋 생성기
  ├── preload/
  │    └── preload.ts        # window.ipcRenderer 웹-REST 인터페이싱 브릿지
  ├── renderer/              # React UI 컴포넌트들
  │    ├── App.tsx
  │    └── components/
  │         ├── Header.tsx
  │         ├── RepositorySelector.tsx
  │         ├── SizeSummary.tsx
  │         ├── TargetSizeSlider.tsx
  │         ├── AssetTable.tsx
  │         └── ReportPanel.tsx
  └── shared/                # 공용 타입 및 유틸리티
       ├── types.ts
       ├── constants.ts
       └── sizeFormat.ts
```

---

## 🛡️ Backup & Safety Policies (백업 및 안전 정책)

1. **강제적 원본 보증 백업**:
   - 최적화 가공이 들어가기 전에, 원본 파일을 `.asset-optimizer-backup/<relPath>` 에 보존 조치합니다. 여러 번 실행되어도 "최초의 순수 원본"이 덮어씌워지지 않도록 보호합니다.
2. **자동 롤백 설계**:
   - `sharp` 변환이나 트렁케이트 퓨리파이 중 I/O 에러 발생 등의 극단적 예외 발생 시, 즉각 백업된 버퍼로부터 원본 파일이 완벽 회생 복구됩니다.
3. **안전 모드 디폴트 처리**:
   - `High Risk`로 분류된 항목과 Spine 연계 텍스처 PNG들은 테이블 상에서 **기본적(Default)으로 선택 해제** 처리되어 사람이 수동 인가한 경우에만 작업 대상에 편입됩니다.

---

## 🖼️ PRISM Image Input Compatibility

- 지원 이미지 형식: `PNG`, `JPG`, `JPEG`, `WebP`
- 권장 해상도: 최소 `512x512`, 최대 `4096x4096`
- 권장 최대 파일 크기: `10MB`
- 스캔 시 이 기준을 벗어난 이미지는 `SPEC WARN` 배지와 상세 경고로 표시됩니다.

---

## ⚠️ Spine & Audio Optimization Constraints (실행 주의사항 및 한계)

- **Spine Atlas 한계**: 1차 MVP 프로토타입은 Spine 아틀라스의 텍스처 레이아웃을 다시 해체하고 우기는 재패킹 연산을 수행하지 않습니다. 대신, 텍스처 이미지의 무리한 크기 축소로 인한 관절 어긋남(alpha offset bleeding)을 지키기 위하여 AI가 리사이징 비율을 1x로 제한하고 고위험군으로 체크하도록 제어됩니다.
- **오디오 최적화**: `ffmpeg-static` 또는 로컬 `ffmpeg` 바이너리를 통해 실제 비트레이트 변환을 수행합니다. FFmpeg를 사용할 수 없는 경우에는 파일을 임의로 줄이지 않고 실패로 표시하여 원본 음원이 깨지지 않도록 보호합니다.
- **Git Commit**: 어플리케이션이 독단적으로 원격 저장소에 commit/push 행위를 하지 않으며, 오직 안전하게 변경 목록만을 diff로 제공합니다.

---

Designed with high precision as a senior design artifact. Ready for local and production deployment.
