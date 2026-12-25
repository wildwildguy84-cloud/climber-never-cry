# 외부 공개 코드·자산 목록 (THIRD_PARTY_LICENSES)

나중에 저장소를 비공개로 바꿔도 문제없게, 자유 라이선스(MIT·BSD·Apache·zlib·CC0)만 쓴다. GPL·AGPL 등 공개 의무가 있는 것은 넣지 않는다. 다른 게임의 코드·그림·레벨·외형은 가져오지 않는다.

| 이름 | 버전 | 쓰는 곳 | 라이선스 | 출처 | 수정 |
| --- | --- | --- | --- | --- | --- |
| ZzFX Micro (Frank Force) | 1.4.0 | prototype/vendor/zzfx.js — 효과음 합성 | MIT | https://github.com/KilledByAPixel/ZzFX · npm zzfx@1.4.0 | AudioContext를 첫 재생 때 만들도록 변경 |

라이브러리 없이 브라우저 기본 기능만 쓴 것: 진동(Vibration API), 화면 꺼짐 방지(Screen Wake Lock API), 서비스 워커.

## ZzFX — MIT License

```
MIT License

Copyright (c) 2019 Frank Force

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## @napi-rs/canvas (개발용 도구, 게임 파일에는 들어가지 않음)
- 용도: `tools/headless/` 에서 브라우저 없이 게임 화면을 PNG로 찍어 손발이 홀드에 닿는지 확인
- 출처: https://github.com/Brooooooklyn/canvas · npm `@napi-rs/canvas`
- 라이선스: MIT
