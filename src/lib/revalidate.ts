import { revalidatePath, revalidateTag } from "next/cache";

// 所有写操作统一调用这一个函数：
// 1) revalidateTag 让 src/lib/queries.ts 里所有 "use cache" 查询结果失效；
// 2) revalidatePath 刷新对应路由的静态壳与客户端路由器缓存。
export function revalidateLibrary(paths: string[] = []) {
  revalidateTag("library-data", "max");
  for (const path of new Set(["/", "/catalog", "/books", "/readers", "/borrow", "/borrow/new", "/reserve", "/reserve/manage", "/stats", "/accounts", "/import", ...paths])) {
    revalidatePath(path);
  }
}
