# gaonmoa-cards

정보 카드(이미지) + 모션 영상을 **클라우드(GitHub Actions)** 에서 렌더하는 파이프라인입니다.
집 PC의 Edge/ffmpeg 렌더는 글자 번짐·계단·압축이 눈에 띄어, 고해상도(2x) 렌더 → lanczos 축소 → 고품질 H.264 로 바꿨습니다.

## 주제 추가하는 법
1. `data/<topic>.json` 을 `data/severance.json` 형식으로 만든다 (제목·행·말풍선·TIP·CTA·출처, `theme`/`ratio` 목록, 선택 사진).
   - `*강조*` 는 강조색, `\n` 은 줄바꿈, CTA 의 `{answer}` 는 core 행의 값으로 카운트업된다.
   - `calc` 가 있으면 `tests/check_data.py` 가 `평균임금×30×연수 = 값` 을 자동 검증한다.
2. 커밋·푸시 (`data/**`, `templates/**` 변경 시 자동 실행; 수동은 Actions → render → Run workflow).
3. 산출물: Actions 의 artifact `cards-<n>` 또는 Release `render-<n>`.
   ```
   gh release download render-1 -R 13deuk-png/gaonmoa-cards
   ```

## 산출물
| 파일 | 설명 |
|---|---|
| `<topic>_<A\|B>_9x16_2160x3840.png`, `…_4x5_2160x2700.png` | 2x 원본 렌더 (deviceScaleFactor 2) |
| `…_1080x1920.png`, `…_1080x1350.png` | 위를 lanczos 로 1x 축소 |
| `…_9x16_motion_silent_noaudio.mp4` | 14초 모션, 오디오 트랙 없음 |
| `…_9x16_motion_silent_track.mp4` | 동일 영상 + 무음 AAC 트랙(업로드 플랫폼용) |

모션: 시간 `t` 의 상태를 결정적으로 계산(`window.setTime`) → 2x 프레임 PNG → lanczos 로 1080x1920 FFV1(무손실) → H.264 (crf 15, yuv420p, +faststart).

## 로컬 실행
```
npm i && npx playwright install chromium
python tests/check_data.py
node scripts/render.mjs            # --no-video / --only <topic>
```
(Windows 에서 Chromium 대신 Edge 를 쓰려면 `PW_CHANNEL=msedge`)

## 라이선스·출처
- 폰트: Black Han Sans, Jua, Do Hyeon, Noto Sans KR — 모두 SIL OFL 1.1 (`fonts/OFL*.txt`).
- 사진 `assets/px_1680905.jpg`: Pixabay Content License, 작성자 stevepb (`assets/SOURCES.md`).
- 마스코트·스티커는 직접 그린 SVG. 코드: MIT.
- 이 저장소에는 비밀값·회사 문서·개인정보가 없고, 공개 계산기 예시 카드만 있습니다.
