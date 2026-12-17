"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import { AdminPage, Pager } from "@/components/admin/admin-page"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { errorText } from "@/lib/api"
import { useAppSelector } from "@/redux/hooks"
import { banUser, changeUserRole, getUsersPaginated, type GetUsersParams } from "@/services/userServices"
import type { PagedResult } from "@/types/product"
import type { UserSummary } from "@/types/user"
import { formatDate } from "@/utils/format"

export default function UsersPage() {
  const me = useAppSelector((s) => s.auth.user)
  const [search, setSearch] = useState("")
  const [filters, setFilters] = useState<GetUsersParams>({ pageNumber: 1, pageSize: 10 })
  const [data, setData] = useState<PagedResult<UserSummary> | null>(null)
  const [error, setError] = useState("")

  useEffect(() => {
    const timer = setTimeout(() => {
      const keyword = search.trim() || undefined
      setFilters((f) => (f.keyword === keyword ? f : { ...f, keyword, pageNumber: 1 }))
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  const load = useCallback(async (isActive: () => boolean = () => true) => {
    try {
      const result = await getUsersPaginated(filters)
      if (!isActive()) return
      setData(result)
      setError("")
    } catch (e) {
      if (isActive()) setError((e as Error).message)
    }
  }, [filters])

  useEffect(() => {
    let active = true
    load(() => active)
    return () => { active = false }
  }, [load])

  const update = async (request: ReturnType<typeof banUser>, message: string) => {
    const res = await request
    if (res.success) toast.success(message)
    else toast.error(errorText(res))
    await load()
  }

  return (
    <AdminPage title="Người dùng">
      <div className="flex flex-wrap gap-2">
        <Input
          placeholder="Tên hoặc email"
          aria-label="Tìm người dùng"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full sm:w-64"
        />
        <Select
          value={filters.role ?? "all"}
          onValueChange={(v) => setFilters((f) => ({ ...f, role: v === "all" ? undefined : (v as UserSummary["role"]), pageNumber: 1 }))}
        >
          <SelectTrigger className="w-[170px]" aria-label="Vai trò"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả vai trò</SelectItem>
            <SelectItem value="User">Khách hàng</SelectItem>
            <SelectItem value="Administrator">Quản trị viên</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={filters.isBanned === undefined ? "all" : String(filters.isBanned)}
          onValueChange={(v) => setFilters((f) => ({ ...f, isBanned: v === "all" ? undefined : v === "true", pageNumber: 1 }))}
        >
          <SelectTrigger className="w-[170px]" aria-label="Trạng thái"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            <SelectItem value="false">Đang hoạt động</SelectItem>
            <SelectItem value="true">Đã khoá</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-xl border bg-background">
        {error ? (
          <p className="p-8 text-center text-destructive">{error}</p>
        ) : !data ? (
          <div className="flex justify-center p-8"><Spinner className="h-8 w-8" /></div>
        ) : data.items.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">Không tìm thấy người dùng nào.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Người dùng</TableHead>
                <TableHead>Ngày tham gia</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead>Vai trò</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map((u) => {
                const isMe = u.id === me?.id
                return (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="font-medium">{u.fullName}{isMe && " (bạn)"}</div>
                      <div className="text-sm text-muted-foreground">{u.email}</div>
                    </TableCell>
                    <TableCell>{formatDate(u.createdAt, "ddmmyyyy")}</TableCell>
                    <TableCell>
                      <Badge variant={u.isBanned ? "destructive" : "secondary"}>{u.isBanned ? "Đã khoá" : "Hoạt động"}</Badge>
                    </TableCell>
                    <TableCell>
                      <Select
                        value={u.role}
                        disabled={isMe}
                        onValueChange={(role) => update(changeUserRole(u.id, role as UserSummary["role"]), "Đã đổi vai trò")}
                      >
                        <SelectTrigger className="w-[150px]" aria-label={`Vai trò của ${u.fullName}`}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="User">Khách hàng</SelectItem>
                          <SelectItem value="Administrator">Quản trị viên</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell className="text-right">
                      {!isMe && (
                        <Button
                          variant={u.isBanned ? "outline" : "destructive"}
                          size="sm"
                          onClick={() => update(banUser(u.id, !u.isBanned), u.isBanned ? "Đã mở khoá tài khoản" : "Đã khoá tài khoản")}
                        >
                          {u.isBanned ? "Mở khoá" : "Khoá"}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </div>
      {data && (
        <Pager
          page={filters.pageNumber}
          totalPages={data.totalPages}
          total={data.totalCount}
          unit="người dùng"
          onChange={(pageNumber) => setFilters((f) => ({ ...f, pageNumber }))}
        />
      )}
    </AdminPage>
  )
}
