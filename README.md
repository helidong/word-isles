# Word Isles · 单词群岛

一个在浏览器里玩的 3D 英语学习探险游戏：从 26 个字母一路走到真实的日常会话。
A 3D English-learning adventure that runs in the browser — from A–Z to real conversations.

**在线玩 / Play:** https://helidong.github.io/word-isles/

## 九座岛，难度逐级提升

| 关卡 | 岛 | 学什么 |
|---|---|---|
| 1 | Alphabet Bay 字母海湾 | 26 个字母的读音与大小写，只听发音找字母 |
| 2 | Word Woods 单词森林 | 20 个名词，看、听、拼写 |
| 3 | Color Garden 彩色花园 | 数字、颜色、大小组成的短语 |
| 4 | Animal Farm 动物农场 | 读懂描述句，找到对应的动物 |
| 5 | Hello Village 你好村 | 问候与自我介绍 |
| 6 | Market Harbor 集市港口 | 点餐、购物、问路 |
| 7 | Sunny School 阳光学校 | 课堂用语、作息、借书、食堂 |
| 8 | Sunshine Park 阳光公园 | 过去时、将来时、比较级、天气 |
| 9 | Sky Airport 天空机场 | 值机、安检、失物招领、广播听力 |

完成一座岛的任务，通往下一座岛的桥就会升起。地图上没标出来的地方藏着 3 座秘密小岛和 28 个宝箱，每个宝箱里有一句英语俚语。

## 玩法

- 29 位 NPC、121 轮对话：选择题、听力理解、把单词排成句子
- 每道题都有「? 词汇帮助」（快捷键 H），列出题目里的单词和中文，点一下能听
- 每位向导都能做「复习挑战」，每组 5 道随机题，可以反复练
- 英文由浏览器自带语音朗读，可在设置里调慢语速、关闭中文提示
- 进度自动保存在浏览器本地
- 右上角「课标」按钮：1050 道国家课程标准英语题，按九座岛的知识点分组（每座岛至少 28 道），每轮 10 题，答完显示解析

## 操作

| 按键 | 作用 |
|---|---|
| WASD / 方向键 | 移动（Shift 奔跑，空格跳） |
| 鼠标拖动 / 滚轮 | 旋转视角 / 缩放 |
| E / Enter | 互动、对话 |
| 1 2 3 | 选择回答 |
| H | 题目词汇帮助 |
| B | 单词本 |

手机上有虚拟摇杆和按钮。

## 本地运行

整个游戏由 `index.html` 和 `curriculum.js`（课标题库数据）组成，直接用浏览器打开即可（需要联网加载 Three.js 和字体）。

- 3D：[Three.js](https://threejs.org/) r128（cdnjs）
- 语音：Web Speech API（Chrome / Safari 效果最好）
- 「课标题库」`curriculum.js` 来自 [cn-math-taxonomy](https://github.com/xiaoyang111222/cn-math-taxonomy)，遵循 [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) 许可，仅用于非商业学习
