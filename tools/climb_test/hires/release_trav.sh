#!/bin/bash
# 옆이동 시험 화면 올리기 (12-29): 기본 샘플과 같은 확인을 거친 뒤 같은 그림·규칙으로, 옆길만 깐 화면
set -e
H=/home/claude/hires; R=/home/claude/climber-never-cry
node $H/precheck.js $H
NOBEND=1 node $H/lock/make_lock.js check $H   # 12-30 정강이 굽히기는 사용자가 고른 새 방법이라 끈 채로 잠근 부분을 비교하고, 굽힌 그림은 따로 확대 검수
DIR=$H/ PAGE=climb-traverse-test.html VER=climb-traverse-version.txt python3 /home/claude/ctest2/build_page.py $H/climb-traverse-test.html $H/climb-traverse-version.txt | tail -1
cp $H/climb-traverse-test.html $H/climb-traverse-version.txt $R/app/
