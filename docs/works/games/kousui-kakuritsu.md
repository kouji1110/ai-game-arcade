## 「降水確率」

- 「降水確率」 (`public/play/kousui-kakuritsu/`): the points are what was read from the sky. 50% is 0 whatever happens, a sure hit +100, a sure miss −300 (`dayScore`, the square of the error, so saying what one believes is always best: the test tries every belief). Never show the old points (75 for 50%): `fromOldScore` turns them exactly into the new ones. Somebody who only adds up the signs should end near +250 a week, random calls far below 0; measure again after changing `SIGNS`, `RAIN_IF_FRONT` or `RAIN_IF_CLEAR` (they also change what the sky of every day does).
