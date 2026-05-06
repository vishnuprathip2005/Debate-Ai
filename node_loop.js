const fs = require('fs');
setInterval(() => {
    fs.appendFileSync('loop.txt', 'TICK ' + new Date().toISOString() + '\n');
}, 1000);
