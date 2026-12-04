"use client";

import { useEffect, useState } from "react";
import { expireOnVisit } from "./actions";

// 页面打开后静默跑一次过期检查；仅在真的释放了预约时提示。
// 这样主页面可以用缓存数据预取，过期检查不影响首屏速度。
export default function ExpireOnVisit() {
  const [detail, setDetail] = useState("");

  useEffect(() => {
    let mounted = true;
    void expireOnVisit()
      .then((result) => {
        if (mounted && result.expired > 0) setDetail(result.detail);
      })
      .catch(() => {}); // 演示环境里过期检查失败不阻断页面
    return () => {
      mounted = false;
    };
  }, []);

  if (!detail) return null;
  return <p className="mb-5 rounded-sm bg-sky-950/40 px-4 py-3 text-sm text-[#9FC5E8]">⏰ 页面加载时自动检查：{detail}</p>;
}
