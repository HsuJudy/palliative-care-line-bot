#!/bin/bash

# Get channel access token from .env
TOKEN=$(grep "LINE_CHANNEL_ACCESS_TOKEN" .env | head -1 | cut -d'=' -f2 | tr -d '"')

# Get rich menu config from the service
node -e "
import('./src/services/richMenuService.js').then(async (module) => {
  const config = module.createDefaultRichMenuConfig();
  console.log(JSON.stringify(config, null, 2));
}).catch(e => {
  console.error('Error:', e.message);
  process.exit(1);
})
" > /tmp/rich-menu-config.json

echo "Validating Rich Menu configuration..."
echo ""

curl -v -X POST https://api.line.me/v2/bot/richmenu/validate \
-H "Authorization: Bearer ${TOKEN}" \
-H "Content-Type: application/json" \
-d @/tmp/rich-menu-config.json

echo ""
echo ""



