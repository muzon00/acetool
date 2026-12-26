# 자격증 공부 — 문제 파일 형식

앱 「📥 새 자료 넣기」에서 고르는 `.json` 파일 모양입니다. 책 PDF와 같이 여러 개를 한 번에 골라도 됩니다.
이 저장소는 공개라서 **실제 책 내용은 여기에 넣지 않습니다.** 아래는 모양만 보여 주는 예시입니다.

```json
{
  "format": "acetool-study",
  "version": 1,
  "exam": "bangjae",
  "title": "예시 문제 파일",
  "made": "2026-12-26",
  "subjects": ["과목1", "과목2", "과목3", "과목4", "과목5"],
  "book": { "name": "책이름.pdf", "fingerprint": "" },
  "questions": [
    { "id": "q1", "subject": 1, "type": "mcq", "stem": "예시 문제 1", "choices": ["보기1", "보기2", "보기3", "보기4"],
      "answer": 2, "explain": "예시 해설", "page": 12, "year": "예시", "tags": ["예시"], "image": "" }
  ],
  "cards": [
    { "id": "c1", "subject": 1, "front": "앞면 글", "back": "뒷면 글", "page": 3 }
  ],
  "formulas": [
    { "id": "f1", "subject": 2, "name": "예시 공식", "expr": "a*b/c",
      "vars": [
        { "key": "a", "label": "값 가", "unit": "단위", "min": 1, "max": 100, "step": 1 },
        { "key": "b", "label": "값 나", "unit": "단위", "min": 0.5, "max": 9.5, "step": 0.5 },
        { "key": "c", "label": "값 다", "unit": "단위", "min": 10, "max": 30, "step": 0.1 }
      ],
      "answerUnit": "단위", "round": 2, "explain": "예시 풀이", "page": 5 }
  ]
}
```

## 칸 설명
- `format` 은 꼭 `"acetool-study"`, `version` 은 꼭 `1`. 아니면 그 파일은 「실패」.
- `exam` (없어도 됨): 어느 자격증에 넣을지. `"sanup"`(산업위생관리기사) 또는 `"bangjae"`(방재기사).
  - 없으면 지금 앱에서 고른 자격증에 들어감. 다른 값이면 그 파일은 「실패」(아무것도 안 바뀜).
- `subjects` (없어도 됨): 5과목 이름. 넣으면 그 자격증의 과목 이름만 바뀜 (다른 자격증은 그대로).
- `book.fingerprint` (없어도 됨): 앱에 넣은 책의 지문값(20글자). 있으면 「책에서 보기」가 그 책을 엶. 없으면 과목 · 쪽 범위로 찾음.
- `id` 는 종류(문제 · 카드 · 공식)마다 겹치지 않게. **같은 id를 다시 넣으면 내용만 바뀌고 푼 기록은 그대로.**
  - 같은 id라도 자격증이 다르면 따로 저장됨 (서로 덮어쓰지 않음).
- 문제: `subject` 1~5, `type` 은 `"mcq"`(4지선다)만, `choices` 는 꼭 4개, `answer` 는 1~4.
  - `page`: 책의 PDF 쪽 번호 (있으면 「📖 책에서 보기」).
  - `image`: `data:image/png;base64,…` (png · jpeg · webp · gif) 글자 그림, 또는 `{ "page": 12, "rect": [x, y, 너비, 높이] }` (0~1 비율)로 책 쪽 일부를 잘라 보여 줌.
- 공식: `expr` 에 쓸 수 있는 것 — 숫자, `vars` 의 `key`, `+ - * / × ÷ ^ ( )`, `log`(상용) `ln` `sqrt` `exp` `pi`.
  - `vars` 에 없는 이름이 식에 있으면 그 공식만 빠짐 (이유가 결과 줄에 나옴).
  - 연습 문제 숫자는 `min + 정수 × step` (max 이하)에서 고름. 채점은 `round` 자리에서 반올림한 만큼 (예: round 2 → ±0.005).
- 알 수 없는 칸은 무시. 형식이 틀린 항목은 빼고 넣으며 몇 개 뺐는지 알려 줌.
