#!/bin/bash
# 고해상도 샘플 올리기: 확인 두 가지(캐릭터 기준·사용자가 괜찮다고 한 부분, 잠근 부분 픽셀 비교)를 통과해야만 페이지를 만들고 올린다.
set -e
H=/home/claude/hires; R=/home/claude/climber-never-cry
node $H/precheck.js $H
node $H/lock/make_lock.js check $H
DIR=$H/ PAGE=climb-hires-test.html VER=climb-hires-version.txt python3 /home/claude/ctest2/build_page.py $H/climb-hires-test.html $H/climb-hires-version.txt | tail -1
cp $H/climb-hires-test.html $H/climb-hires-version.txt $R/app/
