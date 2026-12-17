"use client"

import { Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

const SUBJECTS = ["Câu hỏi chung", "Đơn hàng và vận chuyển", "Thanh toán", "Đổi trả", "Đặt in số lượng lớn", "Góp ý"]

/** Mở ứng dụng email của khách với nội dung soạn sẵn, nên không cần máy chủ gửi thư. */
export function ContactForm({ email }: { email: string }) {
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const body = `${form.get("message")}\n\n${form.get("name")}\n${form.get("phone") ?? ""}`
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(`[TEECRAFT] ${form.get("subject")}`)}&body=${encodeURIComponent(body)}`
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="name" className="text-base font-medium">Họ và tên</Label>
          <Input id="name" name="name" required className="mt-2 h-11" />
        </div>
        <div>
          <Label htmlFor="phone" className="text-base font-medium">Số điện thoại</Label>
          <Input id="phone" name="phone" type="tel" className="mt-2 h-11" />
        </div>
      </div>
      <div>
        <Label htmlFor="subject" className="text-base font-medium">Chủ đề</Label>
        <select id="subject" name="subject" className="mt-2 h-11 w-full rounded-md border border-input bg-transparent px-3 text-sm">
          {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div>
        <Label htmlFor="message" className="text-base font-medium">Tin nhắn</Label>
        <Textarea id="message" name="message" required rows={6} className="mt-2" placeholder="Hãy cho chúng tôi biết chúng tôi có thể giúp gì cho bạn..." />
      </div>
      <Button className="w-full h-12 bg-gradient-to-r from-green-600 to-yellow-500 hover:from-green-700 hover:to-yellow-600 text-white font-semibold text-base shadow-lg hover:shadow-xl transition-all">
        <Send className="h-5 w-5 mr-2" />
        Soạn email
      </Button>
    </form>
  )
}
