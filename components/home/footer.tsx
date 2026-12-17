import { Button } from "@/components/ui/button"
import { Facebook, Github, Instagram } from "lucide-react"
import { site } from "@/lib/site"

export function Footer() {
  return (
    <footer id="contact" className="bg-card border-t border-border">
      <div className="container mx-auto px-4 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
            <div className="h-8 w-8 rounded-lg flex items-center justify-center">
              <img 
                src="/branch.png" 
                alt="TEECRAFT Logo" 
                className="h-8 w-8 object-contain"
              />
            </div>
            <span className="text-xl font-bold text-foreground">TEECRAFT</span>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              {"Quần áo mặc hằng ngày cho nam nữ và dịch vụ in áo thun theo yêu cầu từ 1 chiếc."}
            </p>
            <div className="flex space-x-4">
              {[
                { href: site.github, label: "GitHub", Icon: Github },
                { href: site.facebook, label: "Facebook", Icon: Facebook },
                { href: site.instagram, label: "Instagram", Icon: Instagram },
              ].filter((l) => l.href).map(({ href, label, Icon }) => (
                <Button key={label} variant="ghost" size="icon" asChild>
                  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}>
                    <Icon className="h-5 w-5" />
                  </a>
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground">{"Sản Phẩm"}</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li>
                <a href="/design" className="hover:text-primary transition-colors">
                  {"In Áo Theo Yêu Cầu"}
                </a>
              </li>
              <li>
                <a href="/products" className="hover:text-primary transition-colors">
                  {"Danh Mục Sản Phẩm"}
                </a>
              </li>
              <li>
                <a href="/cart" className="hover:text-primary transition-colors">
                  {"Giỏ Hàng"}
                </a>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-foreground">{"Hỗ Trợ"}</h3>
            <ul className="space-y-2 text-muted-foreground">
              <li>
                <a href="/contact" className="hover:text-primary transition-colors">
                  {"Liên Hệ"}
                </a>
              </li>
              <li>
                <a href="/about" className="hover:text-primary transition-colors">
                  {"Giới Thiệu"}
                </a>
              </li>
              <li>
                <a href="/account" className="hover:text-primary transition-colors">
                  {"Tài Khoản"}
                </a>
              </li>
              <li>
                <a href="/auth/login" className="hover:text-primary transition-colors">
                  {"Đăng Nhập"}
                </a>
              </li>
            </ul>
          </div>

        </div>

        <div className="border-t border-border mt-12 pt-8 text-center text-muted-foreground">
          <p>{`© ${new Date().getFullYear()} Bản quyền thuộc về TEECRAFT.`}</p>
          <p className="text-sm mt-2">{"Design by hdung7903"}</p>
        </div>
      </div>
    </footer>
  )
}
