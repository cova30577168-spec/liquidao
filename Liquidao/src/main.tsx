@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  --bg-main: #F7F9F7;
  --bg-card: #E4EFE7;
  --accent-primary: #529471;
  --accent-alert: #E07A5F;
  --text-main: #24332B;
}

body {
  background-color: var(--bg-main);
  color: var(--text-main);
  margin: 0;
  font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  -webkit-tap-highlight-color: transparent;
}