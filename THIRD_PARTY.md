# 第三方组件

项目的原创代码和随附的星空、礼盒、蛋糕素材采用根目录的 MIT 许可证。以下依赖保留上游许可证和署名。构建时会把这些声明写入网页版与离线礼物。

| 组件 | 仓库内的位置 | 版本与来源 | 许可 |
| --- | --- | --- | --- |
| Three.js | `vendor/three.min.js` | [three.js authors，r160](https://github.com/mrdoob/three.js/tree/r160) | [MIT](vendor/three.LICENSE) |
| MediaPipe Tasks Vision | `vendor/hand/vision_bundle.mjs`、`vendor/hand/wasm/` | [Google，0.10.21](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.21) | [Apache 2.0](vendor/hand/LICENSE) |
| MediaPipe Hand Landmarker | `vendor/hand/hand_landmarker.task` | [Google，float16，版本 1](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) | [Google 模型卡](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20Hand%20Tracking%20%28Lite_Full%29%20with%20Fairness%20Oct%202021.pdf) · [Apache 2.0](vendor/hand/LICENSE) |

手势模型文件的 SHA-256 为 `fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1`。模型与运行时随仓库提供，以支持断网构建和离线识别。有关手掌检测和关键点的工作方式，见 [Google Hand Landmarker 文档](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker)。
