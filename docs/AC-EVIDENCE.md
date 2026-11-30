# 逐条 AC 证据（AC1–AC4）

证据全部来自真实产物：截图由 `scripts/screenshots.mjs` 对本机构建产物做真实浏览器渲染后截取，文本日志由同一轮脚本自动写出；组件测试由 `npm run test` 运行。

| AC | 入口 | 操作 | 预期 | 实测 | 证据 |
| --- | --- | --- | --- | --- | --- |
| AC1 | 7 层平面 | 打开页面 | 已租、空置、预留、不可租 4 种状态颜色可辨，30 天内到期斜纹与待起租角标清晰，图例齐全 | data-status 出现 rented / reserved / upcoming / vacant / unavailable 五类；data-expiring 单元 9 个；待起租角标 1 个；图例 7 条齐全；图例距平面右边缘 < 30px | docs/screenshots/01-floor-color.png ；docs/checks/ac-states.log |
| AC2 | 页面右上角「灰度自查（关闭颜色）」 | 点击开关 | 关闭颜色后仍能靠文字与图案区分状态 | data-grayscale=true；14/14 个单元同时含图案符号与中文状态标签 | docs/screenshots/04-floor-grayscale.png ；docs/screenshots/05-drawer-grayscale.png ；docs/checks/ac-states.log |
| AC3 | 他人预留单元 A7-10 | 悬停 | Tooltip 显示单元号、类型、工位数、状态「他人预留」，不含企业名 | tooltip 文本「单元号A7-10 类型独立办公室 工位数3 状态他人预留 保留至2026-12-12」；组件测试断言 textContent 与 innerHTML 均不含企业名；运营管理员反向对照仍显示企业名 | docs/screenshots/02-tooltip-reserved-by-other.png ；tests/SpaceStatusPage.test.tsx（AC 3 分组 5 个用例）；tests/masking.test.ts |
| AC4 | 抽屉「用此单元报价」 | 点击按钮 | 跳转 URL 含该单元 id | navigate 调用一次，路径 /sales/quotes/new，searchParams.unitId = flr-a7-a7-05 | docs/screenshots/03-drawer-vacant-unit.png ；docs/screenshots/06-quote-page-prefilled.png ；tests/SpaceStatusPage.test.tsx（AC 4 分组 2 个用例） |

## 汇总数字（7 层，房态日期取 mock 基准日 2026-11-30）

| 指标 | 数值 |
| --- | --- |
| 出租率（在租口径） | 24 / 52 = 46.2% |
| 出租率（签约口径，含待起租） | 29 / 52 = 55.8% |
| 在租 / 待起租 / 预留 / 空置 | 24 / 5 / 8 / 15 |
| 30 天内到期工位 | 9 |
| 空间单元 / 工位总数 | 14 / 52 |

汇总数字由 `src/domain/summary.ts` 按工位逐条统计，组件测试用同一函数的结果与卡片逐项比对，不手写常量。
