#!/bin/bash
# iPhone takıldığında otomatik algılar, WhatsApp verisini çeker ve raporlar; her cihazdan sonra sıradakini bekler.
exec "$(dirname "$0")/BASLAT_Mac.command" cihaz --surekli
