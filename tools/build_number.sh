#!/bin/bash
# Android build number: always higher than the previous one, even after a rollback (elapsed minutes).
echo $(( $(date +%s) / 60 - 29000000 ))
