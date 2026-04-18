# LINE Messaging API: Flex Messages JSON Structure Specification

> Source: Official LINE Developers Documentation  
> Last Updated: Based on current LINE Developers documentation

## Table of Contents

1. [Overview](#overview)
2. [Operating Environment](#operating-environment)
3. [Flex Message Structure](#flex-message-structure)
4. [Container Types](#container-types)
5. [Blocks](#blocks)
6. [Components](#components)
7. [Layout and Positioning](#layout-and-positioning)
8. [Sending Flex Messages](#sending-flex-messages)
9. [Examples](#examples)
10. [References](#references)

---

## Overview

Flex Messages are messages that offer an extensive and interactive layout compared to ordinary LINE messages. Ordinary LINE messages deliver only a single source type, such as text, image, and video. You can customize the layout as you want, based on the [CSS Flexible Box (CSS Flexbox)](https://www.w3.org/TR/css-flexbox-1/) specification.

The building blocks of Flex Messages are containers, blocks, and components. Each Flex Message has a single top element, a container which contains message bubbles. Containers can have multiple message bubbles. Bubbles have blocks and blocks have components.

Flex Messages let you set the direction of the text, left-to-right or right-to-left.

### Flex Message Limitation

The same Flex Message may be rendered differently depending on the environment of the recipient device. Rendering may be affected by the device OS, LINE version, device resolution, language settings, and font.

---

## Operating Environment

Flex Messages are supported in all LINE versions. The features listed below aren't supported in all LINE versions:

| Feature | LINE for iOS | LINE for Android | LINE for PC (macOS, Windows) |
|---------|--------------|------------------|----------------------------|
| `maxWidth` property of box<br>`maxHeight` property of box<br>`lineSpacing` property of text<br>Video *1 | 11.22.0 or later | 7.7.0 or later | - |
| The `deca` and `hecto` values in the `size` property of bubble *2<br>`scaling` property of button, text, and icon | 13.6.0 or later | 7.17.0 or later | - |

*1 To make the video component in Flex Messages rendered properly on versions that don't support the video component, specify the `altContent` property. The image you specify in this property gets displayed instead.

*2 If the version of LINE is lower than the version that supports `deca` and `hecto`, the size of the bubble will be displayed as `kilo`.

---

## Flex Message Structure

Flex Messages have a hierarchical structure for building blocks, in three levels:

1. **Container** (top level)
2. **Blocks** (header, hero, body, footer)
3. **Components** (box, text, image, button, etc.)

---

## Container Types

Container is the top-level building block of Flex Messages. Available container types are:

| Type | Description |
|------|-------------|
| **Bubble** | A container that displays a single message bubble |
| **Carousel** | A container that displays multiple message bubbles, laid out side by side |

### Bubble

Bubble is a container that contains only one instance of a message bubble.

**JSON Structure:**
```json
{
  "type": "bubble",
  "size": "nano" | "micro" | "kilo" | "mega" | "giga" | "deca" | "hecto",
  "direction": "ltr" | "rtl",
  "header": { /* block */ },
  "hero": { /* block */ },
  "body": { /* block */ },
  "footer": { /* block */ },
  "styles": {
    "header": { /* block style */ },
    "hero": { /* block style */ },
    "body": { /* block style */ },
    "footer": { /* block style */ }
  }
}
```

### Carousel

Carousel is a container that contains multiple bubbles. You can browse the bubbles in a carousel by scrolling sideways.

**JSON Structure:**
```json
{
  "type": "carousel",
  "contents": [
    { /* bubble */ },
    { /* bubble */ }
  ]
}
```

**Note:** Maximum number of bubbles in a carousel is 12.

---

## Blocks

Block is a unit that composes a bubble. Available block types are:

| Type | Description |
|------|-------------|
| **Header** | Block that displays the message subject or header |
| **Hero** | Block that displays the main image |
| **Body** | Block that displays the main message |
| **Footer** | Block that displays buttons and supplementary information |

The order of placement is from header, hero, body, and footer. You don't have to use all block types in one message bubble. But if used, the block type can be used only once in a message bubble.

**Example with all blocks:**
```json
{
  "type": "bubble",
  "styles": {
    "header": {
      "backgroundColor": "#ffaaaa"
    },
    "body": {
      "backgroundColor": "#aaffaa"
    },
    "footer": {
      "backgroundColor": "#aaaaff"
    }
  },
  "header": {
    "type": "box",
    "layout": "vertical",
    "contents": [
      {
        "type": "text",
        "text": "header"
      }
    ]
  },
  "hero": {
    "type": "image",
    "url": "https://example.com/flex/images/image.jpg",
    "size": "full",
    "aspectRatio": "2:1"
  },
  "body": {
    "type": "box",
    "layout": "vertical",
    "contents": [
      {
        "type": "text",
        "text": "body"
      }
    ]
  },
  "footer": {
    "type": "box",
    "layout": "vertical",
    "contents": [
      {
        "type": "text",
        "text": "footer"
      }
    ]
  }
}
```

---

## Components

Component is a unit that composes a block. Available components are:

| Component | Description |
|-----------|-------------|
| **Box** | Defines a horizontal or vertical layout orientation and holds components together |
| **Button** | Renders a button. When the user taps a button, a specified action is performed |
| **Image** | Renders an image |
| **Video** | Renders a video |
| **Icon** | Renders an icon |
| **Text** | Renders a text string. You can specify the font color, size, and weight |
| **Span** | Renders multiple text strings in different styles |
| **Separator** | Renders a separating line |
| **Filler** | (Deprecated) Renders an empty space |

### Box Component

This component defines a horizontal or vertical layout orientation and holds components together. Any component can be contained, including a box.

**Layout Types:**
- `horizontal`: Components arranged horizontally
- `vertical`: Components arranged vertically
- `baseline`: Components aligned to baseline (for text and icons)

**JSON Structure:**
```json
{
  "type": "box",
  "layout": "horizontal" | "vertical" | "baseline",
  "contents": [
    // Array of components
  ],
  "flex": 0,                    // Optional: flex ratio
  "spacing": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "3xl" | "4xl" | "5xl" | "10px",
  "margin": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px",
  "paddingAll": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px" | "10%",
  "paddingStart": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px" | "10%",
  "paddingEnd": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px" | "10%",
  "paddingTop": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px" | "10%",
  "paddingBottom": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px" | "10%",
  "backgroundColor": "#FFFFFF",
  "borderColor": "#000000",
  "borderWidth": "none" | "light" | "normal" | "medium" | "semi-bold" | "bold",
  "cornerRadius": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl",
  "width": "auto" | "10px" | "10%",
  "maxWidth": "10px" | "10%",
  "height": "auto" | "10px" | "10%",
  "maxHeight": "10px" | "10%",
  "position": "relative" | "absolute",
  "offsetTop": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px" | "10%",
  "offsetBottom": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px" | "10%",
  "offsetStart": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px" | "10%",
  "offsetEnd": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px" | "10%",
  "action": { /* action object */ },
  "justifyContent": "flex-start" | "center" | "flex-end" | "space-between" | "space-around" | "space-evenly",
  "alignItems": "flex-start" | "center" | "flex-end" | "baseline" | "stretch",
  "background": {
    "type": "linearGradient",
    "angle": "0deg" | "45deg" | "90deg" | "180deg",
    "startColor": "#ff0000",
    "endColor": "#0000ff",
    "centerColor": "#00ff00",    // Optional
    "centerPosition": "10%"       // Optional
  }
}
```

### Button Component

This component renders a button. You can set an action to be executed when a user taps the button.

**Button Styles:**
- `primary`: Primary style button
- `secondary`: Secondary style button
- `link`: Link style button

**JSON Structure:**
```json
{
  "type": "button",
  "action": {
    // Action object (see Actions section)
  },
  "flex": 0,
  "margin": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px",
  "height": "sm" | "md",
  "style": "link" | "primary" | "secondary",
  "color": "#000000",
  "gravity": "top" | "bottom" | "center",
  "adjustMode": "shrink-to-fit",
  "scaling": true | false
}
```

**Example:**
```json
{
  "type": "bubble",
  "body": {
    "type": "box",
    "layout": "vertical",
    "spacing": "md",
    "contents": [
      {
        "type": "button",
        "style": "primary",
        "action": {
          "type": "uri",
          "label": "Primary style button",
          "uri": "https://example.com"
        }
      },
      {
        "type": "button",
        "style": "secondary",
        "action": {
          "type": "uri",
          "label": "Secondary style button",
          "uri": "https://example.com"
        }
      },
      {
        "type": "button",
        "style": "link",
        "action": {
          "type": "uri",
          "label": "Link style button",
          "uri": "https://example.com"
        }
      }
    ]
  }
}
```

### Image Component

This component renders an image.

**JSON Structure:**
```json
{
  "type": "image",
  "url": "https://example.com/image.jpg",
  "flex": 0,
  "margin": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px",
  "align": "start" | "end" | "center",
  "gravity": "top" | "bottom" | "center",
  "size": "xxs" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "3xl" | "4xl" | "5xl" | "full" | "50px" | "50%",
  "aspectRatio": "1:1" | "1.51:1" | "1.91:1" | "4:3" | "16:9" | "20:13" | "2:1" | "3:1" | "4:1" | "1:2" | "1:3",
  "aspectMode": "cover" | "fit",
  "backgroundColor": "#FFFFFF",
  "action": { /* action object */ }
}
```

### Video Component

This component renders a video.

**JSON Structure:**
```json
{
  "type": "video",
  "url": "https://example.com/video.mp4",
  "previewUrl": "https://example.com/video_preview.jpg",
  "altContent": {
    "type": "image",
    "size": "full",
    "aspectRatio": "20:13",
    "aspectMode": "cover",
    "url": "https://example.com/image.jpg"
  },
  "aspectRatio": "20:13"
}
```

**Note:** To make the video component rendered properly on versions that don't support the video component, specify the `altContent` property.

### Icon Component

This component renders an icon for decorating the adjacent text. You can use this component only in a baseline box.

**JSON Structure:**
```json
{
  "type": "icon",
  "url": "https://example.com/flex/images/icon.png",
  "size": "xxs" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "3xl" | "4xl" | "5xl" | "10px",
  "aspectRatio": "1:1" | "2:1" | "4:3",
  "margin": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px",
  "position": "relative" | "absolute",
  "offsetTop": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px" | "10%",
  "offsetBottom": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px" | "10%",
  "offsetStart": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px" | "10%",
  "offsetEnd": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px" | "10%",
  "scaling": true | false
}
```

### Text Component

This component renders a text string. You can specify the color, size, and weight of the text. You can wrap long text and adjust the line spacing for wrapped text.

**JSON Structure:**
```json
{
  "type": "text",
  "text": "Text content",
  "size": "xxs" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "3xl" | "4xl" | "5xl" | "10px",
  "flex": 0,
  "margin": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px",
  "color": "#000000",
  "weight": "regular" | "bold",
  "style": "normal" | "italic",
  "decoration": "none" | "underline" | "line-through",
  "align": "start" | "end" | "center",
  "gravity": "top" | "bottom" | "center",
  "wrap": true | false,
  "maxLines": 0,
  "lineSpacing": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "3xl" | "4xl" | "5xl" | "10px",
  "action": { /* action object */ },
  "adjustMode": "shrink-to-fit",
  "scaling": true | false,
  "contents": [
    // Array of span components
  ]
}
```

**Text Wrapping:**

By default, overflowing text is truncated with an ellipsis. To avoid truncation, set the `wrap` property to `true`. You can make a part of the text begin from a new line, with a new line character (`\n`).

**Example:**
```json
{
  "type": "text",
  "text": "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod\n tempor incididunt ut labore et dolore magna aliqua.",
  "wrap": true,
  "lineSpacing": "20px"
}
```

**Note:** The new line character (`\n`) at the end of a text can be rendered differently by the device environment.

### Span Component

This component renders multiple text strings in different styles. You can specify the color, size, weight, and decoration of each text. Span is set to `contents` property of texts.

**JSON Structure:**
```json
{
  "type": "span",
  "text": "Text content",
  "color": "#000000",
  "size": "xxs" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "3xl" | "4xl" | "5xl" | "10px",
  "weight": "regular" | "bold",
  "style": "normal" | "italic",
  "decoration": "none" | "underline" | "line-through"
}
```

**Example:**
```json
{
  "type": "text",
  "text": "hello, world",
  "contents": [
    {
      "type": "span",
      "text": "Hello, world!",
      "decoration": "line-through"
    },
    {
      "type": "span",
      "text": "\nClosing",
      "color": "#ff0000",
      "size": "sm",
      "weight": "bold",
      "decoration": "none"
    },
    {
      "type": "span",
      "text": " ",
      "size": "lg",
      "color": "#00ff00",
      "decoration": "underline",
      "weight": "bold"
    },
    {
      "type": "span",
      "text": "the",
      "size": "lg",
      "color": "#00ff00",
      "decoration": "underline",
      "weight": "bold"
    },
    {
      "type": "span",
      "text": " ",
      "color": "#0000ff",
      "weight": "bold",
      "size": "xxl"
    },
    {
      "type": "span",
      "text": "distance",
      "color": "#0000ff",
      "weight": "bold",
      "size": "xxl"
    }
  ],
  "wrap": true,
  "align": "center"
}
```

### Separator Component

This component renders a separating line inside a box. A vertical line is drawn if included in a box with the horizontal layout. Similarly, a horizontal line is drawn if included in a box with the vertical layout.

**JSON Structure:**
```json
{
  "type": "separator",
  "margin": "none" | "xs" | "sm" | "md" | "lg" | "xl" | "xxl" | "10px",
  "color": "#000000"
}
```

### Filler Component (Deprecated)

**Note:** Filler is deprecated. To add a space, use the properties of each component instead of adding fillers.

This component renders an empty space. You can put a space in between, before, or after components within a box.

**JSON Structure:**
```json
{
  "type": "filler"
}
```

---

## Actions

Actions define what happens when a component is tapped.

### URI Action

Opens a URI when tapped.

```json
{
  "type": "uri",
  "uri": "https://example.com",
  "altUri": {
    "desktop": "https://example.com/desktop"
  }
}
```

### Message Action

Sends a message when tapped.

```json
{
  "type": "message",
  "label": "Button label",
  "text": "Message text to send"
}
```

### Postback Action

Sends postback data when tapped.

```json
{
  "type": "postback",
  "label": "Button label",
  "data": "action=data",
  "displayText": "Display text"
}
```

### Datetime Picker Action

Opens a datetime picker when tapped.

```json
{
  "type": "datetimepicker",
  "label": "Select date",
  "data": "action=select_date",
  "mode": "date" | "time" | "datetime",
  "initial": "2023-12-25T00:00",
  "max": "2024-12-31T23:59",
  "min": "2023-01-01T00:00"
}
```

### Camera Action

Opens the camera when tapped.

```json
{
  "type": "camera",
  "label": "Take photo"
}
```

### Camera Roll Action

Opens the camera roll when tapped.

```json
{
  "type": "cameraRoll",
  "label": "Select photo"
}
```

### Location Action

Opens the location picker when tapped.

```json
{
  "type": "location",
  "label": "Send location"
}
```

---

## Layout and Positioning

### Box Component Orientation

Box components have two orientations, landscape and portrait:

- **Horizontal box** (`layout: "horizontal"`): Main axis is horizontal, cross axis is vertical. Child components placed horizontally.
- **Vertical box** (`layout: "vertical"`): Main axis is vertical, cross axis is horizontal. Child components placed vertically.
- **Baseline box** (`layout: "baseline"`): Main axis is horizontal, cross axis is vertical. Child components placed horizontally, aligned by baseline.

### Component Size

#### Width Allocation in a Horizontal Box

Child components in a horizontal box that have the `flex` property set to 1 or greater share the parent box's width with sibling components. The default value of the `flex` property is 1.

The proportion of width each child component gets is determined by the value of the child component's `flex` property against the sum of the values of the flex properties.

**Example:**
```json
{
  "type": "bubble",
  "body": {
    "type": "box",
    "layout": "horizontal",
    "contents": [
      {
        "type": "text",
        "text": "Lorem ipsum...",
        "wrap": true,
        "color": "#ff0000",
        "flex": 2
      },
      {
        "type": "text",
        "text": "Lorem ipsum...",
        "wrap": true,
        "color": "#0000ff",
        "flex": 3
      }
    ]
  }
}
```

If a component's `flex` property is 0, the component occupies the width required to show all of the component's content, within the box's width.

#### Height Allocation in a Vertical Box

Child components in a vertical box that have the `flex` property set to 1 or greater share the parent box's height with sibling components. The default value of the `flex` property is 0.

### Component Position

#### Horizontally Align Text or Images

To align your text or image components horizontally, use the `align` property:

- `start`: Align to the left
- `end`: Align to the right
- `center`: Align at the center (Default)

#### Vertically Align Text, Images, or Button

To align your text, image, or button components vertically, use the `gravity` property:

- `top`: Align to the top (Default)
- `bottom`: Align to the bottom
- `center`: Align at the middle

**Note:** The `gravity` property is ignored if the component is a child of a baseline box.

#### Position Child Component with Box Padding

You can position your child component in a box component with the padding of the box component. Available padding properties are:

- `paddingAll`: Padding on all sides
- `paddingTop`: Padding on top
- `paddingBottom`: Padding on bottom
- `paddingStart`: Padding at start (left in LTR, right in RTL)
- `paddingEnd`: Padding at end (right in LTR, left in RTL)

Padding can be specified in pixels, percentage (to the parent box width) or with a keyword (`none`, `xs`, `sm`, `md`, `lg`, `xl`, `xxl`).

The properties `paddingTop`, `paddingBottom`, `paddingStart`, and `paddingEnd` take precedence over the `paddingAll` property.

#### Child Component Arrangement with Free Space

You can arrange child components with the remaining space in a box, by axis:

- **`justifyContent`**: Distributes child components along the main axis
  - `flex-start`: Grouped at the start
  - `center`: Grouped at the center
  - `flex-end`: Grouped at the end
  - `space-between`: Evenly distributed with first and last at edges
  - `space-around`: Evenly distributed with space around each component
  - `space-evenly`: Evenly distributed with equal space between components

- **`alignItems`**: Distributes child components along the cross axis
  - `flex-start`: Aligned at the start
  - `center`: Located at the middle
  - `flex-end`: Grouped at the end
  - `baseline`: Aligned by baseline
  - `stretch`: Stretched to fill

**Note:** For `justifyContent` to take effect, the `flex` property of all child components must be 0.

#### Spacing Property for Boxes

You can specify the minimum space between two components with the `spacing` property of the parent box component, in pixels or with a keyword (`none`, `xs`, `sm`, `md`, `lg`, `xl`, `xxl`).

#### Margin Property of Components

You can specify the minimum space before a child component with the `margin` property of the child component, in pixels or with a keyword (`none`, `xs`, `sm`, `md`, `lg`, `xl`, `xxl`).

The `margin` property takes precedence over the parent box's `spacing` property.

#### Offset

A different option to position your component is using offset. The offset properties work differently by the value of the parent component's `position` property, which can be `relative` or `absolute`.

**Offset Properties:**
- `offsetTop`: Shifts the component down from the top
- `offsetBottom`: Shifts the component up from the bottom
- `offsetStart`: Shifts the component away from where the text starts
- `offsetEnd`: Shifts the component away from where the text ends

**Offset when position is relative:**
Shifts the component from the component's original position.

**Offset when position is absolute:**
Shifts the component from the parent component's edges.

**Note:** If you don't specify the offset properties when using absolute position, the position of the component may vary by device. We recommend that you specify the offsets both vertically (`offsetTop` or `offsetBottom`) and horizontally (`offsetStart` or `offsetEnd`).

### Linear Gradient Backgrounds

You can set the background of a box component with a linear gradient. Specify `linearGradient` for the `background.type` property.

**Angle of Linear Gradient:**
- `0deg`: Bottom to top
- `45deg`: Bottom left to top right
- `90deg`: Left to right
- `180deg`: Top to bottom

**Example:**
```json
{
  "type": "box",
  "layout": "vertical",
  "contents": [],
  "background": {
    "type": "linearGradient",
    "angle": "0deg",
    "startColor": "#ff0000",
    "endColor": "#0000ff",
    "centerColor": "#00ff00",
    "centerPosition": "10%"
  },
  "height": "200px"
}
```

### Rendering Order

Components are rendered in the order specified in JSON. The component in the beginning of the JSON definition is rendered first. And then the next component is rendered on top of the previous component. So the last component is rendered at the very top layer of the bubble.

To change the rendering order, change the order of components in the JSON definition.

---

## Sending Flex Messages

To send a Flex Message, make a POST request to the LINE Messaging API:

**Endpoint:** `https://api.line.me/v2/bot/message/push`

**Headers:**
```
Content-Type: application/json
Authorization: Bearer {channel access token}
```

**Request Body:**
```json
{
  "to": "USER_ID",
  "messages": [
    {
      "type": "flex",
      "altText": "This is a Flex Message",
      "contents": {
        // Flex Message container (bubble or carousel)
      }
    }
  ]
}
```

**cURL Example:**
```bash
curl -v -X POST https://api.line.me/v2/bot/message/push \
-H 'Content-Type: application/json' \
-H 'Authorization: Bearer {channel access token}' \
-d '{
  "to": "U4af4980629...",
  "messages": [
    {
      "type": "flex",
      "altText": "This is a Flex Message",
      "contents": {
        "type": "bubble",
        "body": {
          "type": "box",
          "layout": "horizontal",
          "contents": [
            {
              "type": "text",
              "text": "Hello,"
            },
            {
              "type": "text",
              "text": "World!"
            }
          ]
        }
      }
    }
  ]
}'
```

**Important Notes:**
- Always provide an `altText` field when sending Flex Messages. This text is displayed on devices that don't support Flex Messages.
- Maximum message size: 50 KB
- Maximum number of bubbles in a carousel: 12

---

## Examples

### Example 1: Simple "Hello, World!" Message

```json
{
  "type": "bubble",
  "body": {
    "type": "box",
    "layout": "horizontal",
    "contents": [
      {
        "type": "text",
        "text": "Hello,"
      },
      {
        "type": "text",
        "text": "World!"
      }
    ]
  }
}
```

### Example 2: Carousel with Multiple Bubbles

```json
{
  "type": "carousel",
  "contents": [
    {
      "type": "bubble",
      "body": {
        "type": "box",
        "layout": "horizontal",
        "contents": [
          {
            "type": "text",
            "text": "Lorem ipsum dolor sit amet...",
            "wrap": true
          }
        ]
      },
      "footer": {
        "type": "box",
        "layout": "horizontal",
        "contents": [
          {
            "type": "button",
            "style": "primary",
            "action": {
              "type": "uri",
              "label": "Go",
              "uri": "https://example.com"
            }
          }
        ]
      }
    },
    {
      "type": "bubble",
      "body": {
        "type": "box",
        "layout": "horizontal",
        "contents": [
          {
            "type": "text",
            "text": "Hello, World!",
            "wrap": true
          }
        ]
      },
      "footer": {
        "type": "box",
        "layout": "horizontal",
        "contents": [
          {
            "type": "button",
            "style": "primary",
            "action": {
              "type": "uri",
              "label": "Go",
              "uri": "https://example.com"
            }
          }
        ]
      }
    }
  ]
}
```

---

## References

### Official Documentation

- [Send Flex Messages](https://developers.line.biz/en/docs/messaging-api/using-flex-messages/)
- [Flex Message Elements](https://developers.line.biz/en/docs/messaging-api/flex-message-elements/)
- [Flex Message Layout](https://developers.line.biz/en/docs/messaging-api/flex-message-layout/)
- [Flex Message (Messaging API reference)](https://developers.line.biz/en/reference/messaging-api/#flex-message)
- [Flex Message Simulator](https://developers.line.biz/flex-simulator/)
- [Using Flex Message Simulator](https://developers.line.biz/en/docs/messaging-api/using-flex-message-simulator/)

### Related Standards

- [CSS Flexible Box (CSS Flexbox)](https://www.w3.org/TR/css-flexbox-1/)
- [CSS Positioned Layout Module Level 3](https://www.w3.org/TR/css-position-3/)

---

**Document Source:** Extracted from official LINE Developers documentation  
**Last Updated:** Based on current LINE Developers documentation

