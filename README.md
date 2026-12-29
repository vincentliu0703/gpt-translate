# 雅思听写 · IELTS Dictation

雅思听写是一款 Windows 桌面词汇练习工具。你可以听发音拼写英文，也可以看中文默写英文。支持按章节和起止词选题，练习单词、词组和词形变化。拼错的题目会自动进入错题本，可以单独复练。

## 功能

- **两种练习模式**：听音写英文、看中文写英文。错题复练也能切换模式。
- **自选范围**：按词表顺序取起始词到截止词，包含两端。可以筛选题型或打乱顺序。
- **错题本与进度**：保存上次错误拼法和错误次数，支持继续上次练习。记录保存在本机。
- **离线练习**：公共示例使用 Windows 英语语音。原音版可使用本地配套录音。

## 构建与运行

需要 Windows x64、.NET Framework 4.8 或更新版本、Microsoft Edge WebView2 Runtime 和 Windows 英语语音。首次构建会从 NuGet 获取固定版本的 WebView2 SDK。

在仓库根目录打开 PowerShell，执行以下命令：

~~~powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\build.ps1
~~~

双击 dist/demo/IELTSDictation.exe 启动。仓库附有「城市出行」和「日常学习」两个示例章节，可以直接体验两种模式、范围筛选和错题复练。

### 使用已有的本地题库和录音

如果已经有早期的本地安装，可以用其文件构建个人版本。将下面的路径换成原安装目录：

~~~powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\scripts\build.ps1 -LocalSource "C:\path\to\雅思听写"
~~~

构建脚本从原安装目录复制词库、配套录音和 GPT 大小姐图标，程序输出到 dist/local/IELTSDictation.exe。公共示例、个人构建和原安装各自保存进度。

## 操作

| 按键 | 功能 |
| --- | --- |
| Enter | 提交答案或进入下一题 |
| F2 | 重听发音 |
| F3 | 显示拼写提示 |
| Esc | 保存并返回 |

题目按词表中的目标拼法判定。拼错的题目答对后仍会保留在错题本，可以手动移除。

## 项目结构

- [src/](src/) 包含 Windows 窗口、音频片段读取和 Windows 英语朗读。
- [web/](web/) 包含练习界面、错题与进度逻辑以及示例词表。
- [scripts/build.ps1](scripts/build.ps1) 用于构建演示版或导入已有本地安装。

## 资料与发布

公开仓库提供程序源码与独立编写的示例词表。教材配套录音、完整词库和原安装的角色图标供已有资料的用户在本地导入。.gitignore 排除了构建输出、音频和依赖缓存。 [学为贵配套录音页面](https://www.guixue.com/words/primary.shtml)

GitHub 仓库可命名为 **ielts-dictation**。下面这句话可以填写在仓库的 Description 栏：

> Windows 雅思词汇练习工具，支持听音写英文、看中文默写、起止词选题和错题复练。

