#!/bin/bash
# Numéro Android : toujours plus grand que le précédent, même pour un retour arrière (minutes écoulées).
echo $(( $(date +%s) / 60 - 29000000 ))
