/** Executed in the playground and printed verbatim in the generation prompt. */
export const renderEstimate = `root = Col([Title("10 秒动画 · 渲染估算"), Text("单机串行渲染，假设每帧用时相同。"), rate, time, Divider(), summary, reset, ask])
$fps = 24
$seconds = 5
frames = 10 * $fps
total = frames * $seconds
rate = Slider($fps, 12, 60, 1, "帧率", " fps")
time = Slider($seconds, 1, 30, 1, "每帧耗时", " 秒")
summary = Text(frames + " 帧 · 总耗时 " + total + " 秒")
reset = Button("恢复初始值", @Reset($fps, $seconds))
ask = Button("分析渲染预算", @ToAssistant("怎样缩短这段动画的渲染时间？", {fps: $fps, secondsPerFrame: $seconds, frames: frames, totalSeconds: total}))`;
