# How LINE Determines Which Rich Menu to Display

## 🎯 Rich Menu Priority System

LINE uses a **priority-based system** to determine which rich menu a user sees. The priority order is (from highest to lowest):

### Priority Order (Highest → Lowest)

1. **Per-User Rich Menu** (最高優先級)
   - Set via: `linkRichMenuToUser(userId, richMenuId)` API
   - Specific to an individual user
   - Overrides all other rich menus for that user
   - Example use case: Custom menu for VIP users

2. **Default Rich Menu** (中等優先級)
   - Set via: `setDefaultRichMenu(richMenuId)` API
   - Applied to all users who don't have a per-user rich menu
   - **This is what your bot currently uses**

3. **LINE Official Account Manager Default** (最低優先級)
   - Set manually in LINE Official Account Manager (web interface)
   - Only used if no API-set default rich menu exists

## 📋 How It Works

When a user opens the chat screen, LINE checks in this order:

```
1. Does this user have a per-user rich menu?
   └─ YES → Show per-user rich menu
   └─ NO → Continue to step 2

2. Is there a default rich menu set via API?
   └─ YES → Show default rich menu
   └─ NO → Continue to step 3

3. Is there a default rich menu in LINE Manager?
   └─ YES → Show manager-set default
   └─ NO → No rich menu displayed
```

## 🔍 Your Current Setup

Based on your code, you're using **Default Rich Menu** (priority level 2):

```javascript
// This sets the default rich menu for all users
await setDefaultRichMenu(richMenuId);
```

This means:
- ✅ All users see the same rich menu
- ✅ When a user opens the chat, they see your default rich menu
- ✅ No per-user rich menus are set (unless set programmatically)

## 📱 Checking What's Currently Set

### Check Default Rich Menu

```bash
node -e "
import('./src/services/richMenuService.js').then(m => 
  m.getDefaultRichMenuId().then(id => 
    console.log('Default Rich Menu ID:', id || 'None set')
  )
)
"
```

Or use the diagnostic script:
```bash
node diagnose-rich-menu.js
```

### Check Per-User Rich Menu (for a specific user)

```javascript
import { getUserRichMenuId } from './src/services/richMenuService.js';

const userId = 'YOUR_USER_ID';
const userRichMenuId = await getUserRichMenuId(userId);
console.log('User Rich Menu ID:', userRichMenuId || 'None (will use default)');
```

## 🔧 Setting Rich Menus

### Set Default Rich Menu (What You're Using)

```javascript
import { setDefaultRichMenu } from './src/services/richMenuService.js';

const richMenuId = 'richmenu-xxxxx';
await setDefaultRichMenu(richMenuId);
```

This makes the rich menu visible to **all users** who don't have a per-user rich menu.

### Set Per-User Rich Menu (Higher Priority)

```javascript
import { linkRichMenuToUser } from './src/services/richMenuService.js';

const userId = 'U1234567890abcdef';
const richMenuId = 'richmenu-xxxxx';
await linkRichMenuToUser(userId, richMenuId);
```

This makes the rich menu visible **only to that specific user** (and overrides the default).

### Remove Per-User Rich Menu

```javascript
import { unlinkRichMenuFromUser } from './src/services/richMenuService.js';

const userId = 'U1234567890abcdef';
await unlinkRichMenuFromUser(userId);
```

After removing, the user will see the default rich menu (if one exists).

## 🎯 Important Points

1. **Only one rich menu shows at a time** - The highest priority one wins

2. **Per-user rich menu overrides default** - If a user has a per-user rich menu, they won't see the default

3. **Default rich menu is for everyone** - When you set a default, all users without per-user menus see it

4. **Multiple rich menus can exist** - You can have many rich menus created, but only one is active per user

5. **Rich menu must have an image** - A rich menu won't display until an image is uploaded

## 📊 Current Status in Your Code

Looking at your `richMenuService.js`:

```javascript
// Default rich menu cache
let defaultRichMenuId = null;

// Functions available:
- getDefaultRichMenuId()        // Check what's set as default
- setDefaultRichMenu(id)        // Set default rich menu
- linkRichMenuToUser(user, id)  // Set per-user rich menu
- getUserRichMenuId(user)       // Check user's specific menu
- ensureDefaultRichMenu()       // Auto-create if missing
- ensureUserRichMenu(user)      // Set per-user menu for user
```

Your bot uses `ensureDefaultRichMenu()` when a user follows, which ensures a default rich menu exists for all users.

## 🔍 Debugging: Which Menu is Showing?

To check what a specific user sees:

```javascript
import { 
  getUserRichMenuId, 
  getDefaultRichMenuId 
} from './src/services/richMenuService.js';

const userId = 'USER_ID_HERE';

// Check per-user menu (highest priority)
const userMenu = await getUserRichMenuId(userId);
if (userMenu) {
  console.log(`User sees per-user menu: ${userMenu}`);
} else {
  // Check default menu (fallback)
  const defaultMenu = await getDefaultRichMenuId();
  if (defaultMenu) {
    console.log(`User sees default menu: ${defaultMenu}`);
  } else {
    console.log('No rich menu set for this user');
  }
}
```

## 📝 Summary

**LINE determines which rich menu to show using this priority:**

1. **Per-User Rich Menu** → If set, shows this (highest priority)
2. **Default Rich Menu** → If no per-user menu, shows this (your current setup)
3. **Manager Default** → If no API-set default, shows this (lowest priority)

Your bot currently uses **Default Rich Menu**, which means all users see the same menu (unless you specifically set per-user menus).



