# 晴空来信 · UI 风格指南

mewCat 的界面以「晴空邮局」为主题。设置页像一张白色写信桌，侧边栏把同一套色彩和控件压缩到窄屏，网页上的悬浮入口使用纸飞机邮戳意象。新增或调整界面时，以本文为项目 UI 风格入口。

## 色彩、字体与层级

- **配色**：用浅蓝背景托起白色内容面板。主操作、选中态和焦点使用天空蓝，邮票暖黄只做小面积点缀。成功、警告和错误使用对应的语义色。
- **文字**：标题用 `--font-display`，正文用 `--font-family`，均优先使用随扩展打包的寒蝉全圆体。模型名、URL、版本号和耗时用 `--font-mono`。[字体来源与授权](../src/public/assets/fonts/README.md)
- **层级**：用留白、细边框和轻阴影区分纸面。普通按钮与输入框使用 `--radius-md`，卡片使用 `--radius-lg`，浮层使用 `--radius-xl`，胶囊标签使用 `--radius-full`。颜色、间距、圆角和字体的具体值以共享主题为准；网页注入界面也通过 Shadow DOM 宿主使用这些变量。[主题变量](../src/styles/theme.scss)

## 设置页与侧边栏控件

| 场景 | 风格约定 |
| --- | --- |
| 输入与选择 | 设置页输入框、侧边栏的语言选择框、角色选择框和标题栏共用透亮的表面。默认背景取 `--control-surface-bg`，交互高亮取 `--control-surface-active-bg`。 |
| 角色标签 | 标签高 32px，可换行。添加按钮放在标签末尾，宽 44px、高 32px，居中显示 16px 加号。点击后打开可搜索的角色列表。 |
| 交互状态 | 悬停、选中或展开时，用蓝色边框和浅蓝底提示状态。键盘焦点保留清晰的焦点环，禁用控件降低强调程度。 |

可用设置页输入框对照侧边栏控件的背景，用角色标签对照添加按钮的高度、圆角和选中态。[设置页表单](../src/styles/options.scss) · [侧边栏](../src/pages/sidepanel/styles.ts) · [角色标签与添加按钮](../src/components/TranslationRolePicker/styles.ts)

## 品牌、插画与动效

- **品牌标识**采用白猫探出浅蓝信封的轮廓。32px 时应能分辨猫耳和信封，16px 时仍能认出整体形状。[Logo 设计说明](../design-preview/sky-letter-logo/prompt.md)
- **设置页插画**使用海岸、写信桌、信件档案室等场景。主体靠右，文字侧保留浅色留白，叠加白色遮罩保证可读性。正文卡片插画图标采用 52px，页头采用 64px；操作按钮使用随文字颜色变化的 SVG 图标。装饰图不接收点击，窄屏卡片收为单列，下拉菜单和焦点环应完整可见。[素材使用说明](ui-previews/sky-post-office/options-assets.md) · [素材预览册](ui-previews/sky-post-office/materials-preview.html) · [操作图标](../src/components/Icon/README.md)
- **加载反馈**使用透明背景的手绘三花猫原地奔跑循环。小尺寸下保留耳朵、尾巴和四肢的轮廓，首尾姿态自然衔接。界面动效遵循用户的减少动态效果偏好。[三花猫造型与动作](ui-previews/running-cat-motion.md)

样式组件的文件位置、`SCx` 命名和 `SC` 导入方式见[扩展开发约定](../AGENTS.md#css-in-js)。
