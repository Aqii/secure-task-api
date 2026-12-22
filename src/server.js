const { createApp } = require("./app");
const port = process.env.PORT || 3000;
createApp().listen(port, () => console.log(`secure-task-api listening on ${port}`));
