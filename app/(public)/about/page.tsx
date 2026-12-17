import type { Metadata } from "next"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Heart, Lightbulb, Users, Target, Sparkles, MapPin, Mail, Phone, Facebook } from "lucide-react"
import Image from "next/image"

export const metadata: Metadata = {
  title: "Về Chúng Tôi - TEECRAFT",
  description: "TEECRAFT là cửa hàng thời trang trực tuyến với quần áo mặc hằng ngày cho nam nữ và dịch vụ in áo thun theo yêu cầu từ 1 chiếc.",
  keywords: "TEECRAFT, thời trang, quần áo, in áo thun, in áo theo yêu cầu, cửa hàng quần áo Việt Nam",
}

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-yellow-50">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-white via-green-50/30 to-yellow-50/40 py-20">
        <div className="absolute inset-0 bg-gradient-to-r from-green-600/5 to-yellow-500/5"></div>
        
        {/* Decorative elements */}
        <div className="absolute top-20 right-20 w-64 h-64 bg-green-400/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-20 left-20 w-96 h-96 bg-yellow-300/10 rounded-full blur-3xl"></div>
        
        <div className="container mx-auto px-4 text-center relative z-10">
          <Badge className="mb-6 bg-gradient-to-r from-green-600 to-yellow-500 text-white border-none px-6 py-2 text-sm font-medium">
            <Sparkles className="h-4 w-4 mr-2" />
            Khởi Tạo Phong Cách Riêng
          </Badge>
          
          <h1 className="text-4xl md:text-6xl font-bold mb-6 bg-gradient-to-r from-green-700 via-green-600 to-yellow-600 bg-clip-text text-transparent leading-tight font-[family-name:var(--font-playfair)] tracking-wide antialiased">
            Mỗi chiếc áo kể một câu chuyện
          </h1>
          
          <p className="text-xl text-gray-700 max-w-3xl mx-auto mb-8 leading-relaxed">
            TEECRAFT bán quần áo mặc hằng ngày cho nam và nữ, đồng thời nhận in áo thun theo hình của bạn, đặt từ 1 chiếc.
          </p>
          
          {/* Hero Image */}
          <div className="mt-16 grid md:grid-cols-2 gap-8 max-w-6xl mx-auto">
            <div className="relative w-full aspect-[3/2] group">
              <div className="absolute inset-0 bg-gradient-to-br from-green-500/20 to-yellow-400/20 rounded-xl group-hover:scale-105 transition-transform duration-300"></div>
              <Image
                src="/about_1.png"
                alt="Áo thun in theo yêu cầu của TEECRAFT"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover object-bottom rounded-xl shadow-2xl"
              />
            </div>
            <div className="relative w-full aspect-[3/2] group">
              <div className="absolute inset-0 bg-gradient-to-br from-yellow-400/20 to-green-500/20 rounded-xl group-hover:scale-105 transition-transform duration-300"></div>
              <Image
                src="/products/hoodie-xam.jpg"
                alt="Áo hoodie nỉ bông của TEECRAFT"
                fill
                sizes="(max-width: 768px) 100vw, 50vw"
                className="object-cover rounded-xl shadow-2xl"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Description Section */}
      <section className="py-20 bg-white">
        <div className="container mx-auto px-4 max-w-4xl">
          <Card className="border-2 border-green-100 shadow-xl bg-gradient-to-br from-white to-green-50/30">
            <CardContent className="pt-8">
              <p className="text-lg text-gray-800 leading-relaxed">
                Chúng tôi chọn những món đồ dễ mặc, dễ phối và bền: áo thun, sơ mi, quần jeans, áo khoác, đầm và phụ kiện. Mỗi sản phẩm đều ghi rõ chất liệu, kích thước và số lượng còn trong kho để bạn yên tâm khi đặt hàng.
                <br /><br />
                Muốn một chiếc áo của riêng mình? Bạn có thể tải hình lên, đặt vào mặt trước hoặc mặt sau áo, xem trước ngay trên màn hình rồi đặt in. Kho hình có sẵn của chúng tôi cũng giúp bạn bắt đầu nhanh hơn.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Mission, Vision, Objectives Sections */}
      <section className="py-20 bg-gradient-to-br from-green-50/50 via-white to-yellow-50/50">
        <div className="container mx-auto px-4 max-w-6xl">
          <div className="grid md:grid-cols-3 gap-8">
            {/* Mission */}
            <Card className="border-2 border-green-200 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 bg-white">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between mb-3">
                  <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border border-green-200">
                    <Lightbulb className="h-4 w-4 mr-1" /> Sứ Mệnh
                  </Badge>
                  <Heart className="h-6 w-6 text-green-600" />
                </div>
                <CardTitle className="text-2xl font-bold text-green-900 font-[family-name:var(--font-playfair)] tracking-wide">Sứ Mệnh Của Chúng Tôi</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 leading-relaxed">
                  Giúp mọi người mua được quần áo tốt với giá hợp lý, và dễ dàng có một chiếc áo mang dấu ấn riêng mà không cần đặt số lượng lớn.
                </p>
              </CardContent>
            </Card>

            {/* Vision */}
            <Card className="border-2 border-yellow-200 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 bg-white">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between mb-3">
                  <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100 border border-yellow-200">
                    <Users className="h-4 w-4 mr-1" /> Tầm Nhìn
                  </Badge>
                  <Target className="h-6 w-6 text-yellow-600" />
                </div>
                <CardTitle className="text-2xl font-bold text-yellow-900 font-[family-name:var(--font-playfair)] tracking-wide">Tầm Nhìn Của Chúng Tôi</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 leading-relaxed">
                  Trở thành cửa hàng quần áo trực tuyến được khách hàng Việt Nam tin tưởng quay lại, và là lựa chọn đầu tiên khi cần in áo cho cá nhân, nhóm bạn hay lớp học.
                </p>
              </CardContent>
            </Card>

            {/* Objectives */}
            <Card className="border-2 border-amber-200 shadow-xl hover:shadow-2xl transition-all duration-300 hover:-translate-y-1 bg-white">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between mb-3">
                  <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border border-amber-200">
                    <MapPin className="h-4 w-4 mr-1" /> Mục Tiêu
                  </Badge>
                  <Sparkles className="h-6 w-6 text-amber-600" />
                </div>
                <CardTitle className="text-2xl font-bold text-amber-900 font-[family-name:var(--font-playfair)] tracking-wide">Mục Tiêu Của Chúng Tôi</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 leading-relaxed">
                  - Nhiều mẫu mã hơn, đủ size cho nhiều dáng người.
                  <br />- Giao hàng nhanh hơn, đổi trả đơn giản hơn.
                  <br />- Ưu tiên chất liệu bền và thân thiện với môi trường.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Contact Section - Phiên bản nhẹ nhàng */}
      <section className="py-20 bg-white relative overflow-hidden">
        {/* Decorative subtle accents */}
        <div className="absolute top-10 right-10 w-32 h-32 bg-green-100 rounded-full blur-2xl opacity-30"></div>
        <div className="absolute bottom-10 left-10 w-32 h-32 bg-yellow-100 rounded-full blur-2xl opacity-30"></div>
        
        <div className="container mx-auto px-4 text-center relative z-10">
          <Badge className="mb-6 bg-gradient-to-r from-green-600 to-yellow-500 text-white border-none px-6 py-2 text-sm font-medium">
            <Sparkles className="h-4 w-4 mr-2" />
            Kết Nối Với Chúng Tôi
          </Badge>
          
          <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 font-[family-name:var(--font-playfair)] tracking-wide antialiased">
            Sẵn sàng kể câu chuyện của bạn?
          </h2>
          <p className="text-gray-600 mb-10 max-w-2xl mx-auto text-lg">
            Tham gia cộng đồng TEECRAFT và bắt đầu cá nhân hóa ngay hôm nay.
          </p>
          
          {/* Buttons */}
          <div className="flex justify-center mb-12">
            <a href="https://www.facebook.com/profile.php?id=61581261208179" target="_blank" rel="noopener noreferrer">
              <Button className="flex items-center space-x-2 bg-gradient-to-r from-green-600 to-yellow-500 text-white hover:from-green-700 hover:to-yellow-600 shadow-lg hover:shadow-xl transition-all px-8 py-6 text-lg font-semibold">
                <Facebook className="h-5 w-5" />
                <span>Theo Dõi Facebook</span>
              </Button>
            </a>
          </div>

          {/* Contact Details */}
          <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto text-left mb-16">
            {/* Phone */}
            <div className="flex items-center space-x-4 p-6 bg-gradient-to-br from-green-50 to-white rounded-xl shadow-md hover:shadow-lg transition-all border border-green-100">
              <div className="p-3 bg-green-100 rounded-full">
                <Phone className="h-6 w-6 text-green-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Số Điện Thoại</p>
                <a href="tel:+84332210528" className="text-lg font-semibold text-green-700 hover:text-green-800">
                  0332 210 528
                </a>
              </div>
            </div>

            {/* Email */}
            <div className="flex items-center space-x-4 p-6 bg-gradient-to-br from-yellow-50 to-white rounded-xl shadow-md hover:shadow-lg transition-all border border-yellow-100">
              <div className="p-3 bg-yellow-100 rounded-full">
                <Mail className="h-6 w-6 text-yellow-700" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-gray-600">Email</p>
                <a href="mailto:teecraft942025@gmail.com" className="text-base font-semibold text-yellow-700 hover:text-yellow-800 break-all">
                  teecraft942025@gmail.com
                </a>
              </div>
            </div>

            {/* Address */}
            <div className="flex items-start space-x-4 p-6 bg-gradient-to-br from-amber-50 to-white rounded-xl shadow-md hover:shadow-lg transition-all border border-amber-100">
              <div className="p-3 bg-amber-100 rounded-full mt-1">
                <MapPin className="h-6 w-6 text-amber-700" />
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Địa Chỉ</p>
                <p className="text-base font-semibold text-amber-700">
                  Đê La Thành, Đống Đa, Hà Nội, Việt Nam
                </p>
              </div>
            </div>
          </div>

          {/* Footer Image - smaller and more subtle */}
          <div className="mt-12 relative w-full max-w-4xl mx-auto aspect-[21/9] rounded-2xl overflow-hidden shadow-xl">
            <Image
              src="/about_3.png"
              alt="Workspace sáng tạo TEECRAFT"
              fill
              sizes="(max-width: 1024px) 100vw, 900px"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-gray-900/20 to-transparent"></div>
          </div>
        </div>
      </section>
    </div>
  )
}
