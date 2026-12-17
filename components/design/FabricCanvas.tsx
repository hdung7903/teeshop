"use client";

import React, {
  useState,
  useRef,
  useEffect,
} from "react";
import { errorText } from "@/lib/api";
import { createProductDesign } from "@/services/productDesignServices";
import { getTemplatesByProduct } from "@/services/templateServices";
import { uploadImage } from "@/services/storageService";
import {
  getSampleImages,
  type SampleImage,
} from "@/services/sampleImageService";
import { toast } from "sonner";
import {
  Trash2,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  MoveUp,
  MoveDown,
  Type,
  Upload,
  Image as ImageIcon,
} from "lucide-react";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// Types
interface BaseDecoration {
  id: number;
  x: number;
  y: number;
  rotation: number;
  visible: boolean;
  locked: boolean;
  shadow: boolean;
  opacity: number;
  name: string;
}

interface ImageDecoration extends BaseDecoration {
  type: "image";
  imageUrl: string;
  width: number;
  height: number;
  originalAspectRatio: number; // Store original image aspect ratio
  imageElement?: HTMLImageElement;
  sampleImageId?: string; // Store shop photo ID if this is a shop photo
}

type Decoration = ImageDecoration;

interface TShirtDesignerProps {
  productId: string;
  productOptionValueId: string;
}

type Side = "front" | "back" | "leftSleeve" | "rightSleeve";

const EDITOR_SIZE = 615;
const HANDLE_SIZE = 10;
const MIN_SIZE = 20;

const SIDES: Side[] = ["front", "back", "leftSleeve", "rightSleeve"];
const EMPTY_IMAGES: Record<Side, string> = {
  front: "",
  back: "",
  leftSleeve: "",
  rightSleeve: "",
};
const NO_TEMPLATES: Record<Side, string | null> = {
  front: null,
  back: null,
  leftSleeve: null,
  rightSleeve: null,
};

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

// h, v: vị trí nút kéo theo chiều ngang/dọc so với tâm hình (-1, 0 hoặc 1).
const HANDLES = [
  { h: -1, v: -1, cursor: "nwse-resize" },
  { h: 1, v: -1, cursor: "nesw-resize" },
  { h: 1, v: 1, cursor: "nwse-resize" },
  { h: -1, v: 1, cursor: "nesw-resize" },
  { h: 0, v: -1, cursor: "ns-resize" },
  { h: 1, v: 0, cursor: "ew-resize" },
  { h: 0, v: 1, cursor: "ns-resize" },
  { h: -1, v: 0, cursor: "ew-resize" },
];
type Handle = (typeof HANDLES)[number];

type Drag =
  | { kind: "move"; start: Decoration; x: number; y: number }
  | { kind: "resize"; start: Decoration; handle: Handle };

/** Đổi toạ độ trên khung sang toạ độ tính từ tâm hình, đã trừ góc xoay. */
function toLocal(dec: Decoration, x: number, y: number) {
  const angle = (-dec.rotation * Math.PI) / 180;
  const dx = x - dec.x;
  const dy = y - dec.y;
  return {
    x: dx * Math.cos(angle) - dy * Math.sin(angle),
    y: dx * Math.sin(angle) + dy * Math.cos(angle),
  };
}

function isInside(dec: Decoration, x: number, y: number) {
  const p = toLocal(dec, x, y);
  return Math.abs(p.x) <= dec.width / 2 && Math.abs(p.y) <= dec.height / 2;
}

function findHandle(dec: Decoration, x: number, y: number) {
  const p = toLocal(dec, x, y);
  return HANDLES.find(
    ({ h, v }) =>
      Math.abs(p.x - (h * dec.width) / 2) <= HANDLE_SIZE &&
      Math.abs(p.y - (v * dec.height) / 2) <= HANDLE_SIZE
  );
}

/** Đổi cỡ theo nút đang kéo, cạnh hoặc góc đối diện đứng yên. */
function resizeDecoration(
  start: Decoration,
  { h, v }: Handle,
  x: number,
  y: number
) {
  const p = toLocal(start, x, y);
  let width = h ? Math.max(MIN_SIZE, h * p.x + start.width / 2) : start.width;
  let height = v ? Math.max(MIN_SIZE, v * p.y + start.height / 2) : start.height;
  // Kéo góc thì giữ tỉ lệ, kéo cạnh thì đổi một chiều.
  if (h && v) {
    const scale = Math.max(width / start.width, height / start.height);
    width = start.width * scale;
    height = start.height * scale;
  }
  const angle = (start.rotation * Math.PI) / 180;
  const dx = (h * (width - start.width)) / 2;
  const dy = (v * (height - start.height)) / 2;
  return {
    width,
    height,
    x: start.x + dx * Math.cos(angle) - dy * Math.sin(angle),
    y: start.y + dx * Math.sin(angle) + dy * Math.cos(angle),
  };
}

function drawSelection(ctx: CanvasRenderingContext2D, dec: Decoration) {
  ctx.globalAlpha = 1;
  ctx.shadowColor = "transparent";
  ctx.strokeStyle = "#43963d";
  ctx.fillStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 4]);
  ctx.strokeRect(-dec.width / 2, -dec.height / 2, dec.width, dec.height);
  ctx.setLineDash([]);
  ctx.lineWidth = 2;
  for (const { h, v } of HANDLES) {
    const left = (h * dec.width) / 2 - HANDLE_SIZE / 2;
    const top = (v * dec.height) / 2 - HANDLE_SIZE / 2;
    ctx.fillRect(left, top, HANDLE_SIZE, HANDLE_SIZE);
    ctx.strokeRect(left, top, HANDLE_SIZE, HANDLE_SIZE);
  }
}
const PREVIEW_SIZE = 1000;
const MAX_PRINT_SIZE = 2400;

/** Vẽ một hình lên áo. Dùng chung cho canvas đang sửa và ảnh xem trước khi lưu. */
function drawDecoration(ctx: CanvasRenderingContext2D, dec: Decoration) {
  if (!dec.imageElement) return;
  ctx.globalAlpha = dec.opacity;
  if (dec.shadow) {
    ctx.shadowColor = "rgba(0, 0, 0, 0.3)";
    ctx.shadowBlur = 8;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 3;
  }
  ctx.drawImage(
    dec.imageElement,
    -dec.width / 2,
    -dec.height / 2,
    dec.width,
    dec.height
  );
}

const loadImage = (src: string, error = "Không tải được ảnh mẫu áo") =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(error));
    img.src = src;
  });

// Tên biến CSS của các font đã nạp trong app/layout.tsx.
const FONTS = [
  { label: "Không chân", variable: "--font-inter" },
  { label: "Có chân", variable: "--font-playfair" },
  { label: "Đơn cách", variable: "--font-roboto-mono" },
];

/** Biến chữ thành ảnh PNG nền trong. Nhờ vậy chữ dùng chung mọi thao tác và đường in với hình. */
async function renderText(text: string, fontVariable: string, color: string) {
  const family = getComputedStyle(document.body).getPropertyValue(fontVariable) || "sans-serif";
  const font = (size: number) => `700 ${size}px ${family}`;
  await document.fonts.load(font(100), text);
  const ctx = document.createElement("canvas").getContext("2d")!;
  ctx.font = font(100);
  const size = Math.min(300, (100 * (MAX_PRINT_SIZE - 100)) / ctx.measureText(text).width);
  ctx.font = font(size);
  const { width } = ctx.measureText(text);
  ctx.canvas.width = Math.ceil(width + size * 0.2);
  ctx.canvas.height = Math.ceil(size * 1.5); // đủ chỗ cho dấu tiếng Việt
  ctx.font = font(size); // đổi cỡ canvas làm mất font đã đặt
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, ctx.canvas.width / 2, ctx.canvas.height / 2);
  return ctx.canvas.toDataURL("image/png");
}

/** Dựng ảnh xem trước của một mặt áo trên canvas riêng, không đụng tới canvas đang hiển thị. */
async function renderSide(background: string, decorations: Decoration[]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = PREVIEW_SIZE;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, PREVIEW_SIZE, PREVIEW_SIZE);
  ctx.drawImage(await loadImage(background), 0, 0, PREVIEW_SIZE, PREVIEW_SIZE);
  ctx.scale(PREVIEW_SIZE / EDITOR_SIZE, PREVIEW_SIZE / EDITOR_SIZE);
  for (const dec of decorations) {
    if (!dec.visible) continue;
    ctx.save();
    ctx.translate(dec.x, dec.y);
    ctx.rotate((dec.rotation * Math.PI) / 180);
    drawDecoration(ctx, dec);
    ctx.restore();
  }
  return canvas;
}

/** Hình gốc ở độ phân giải cao cho xưởng in, đã áp tỉ lệ rộng/cao khách kéo trên áo. */
function renderPrintImage(dec: Decoration) {
  const img = dec.imageElement!;
  const ratio = dec.width / dec.height;
  let width = Math.max(img.naturalWidth, img.naturalHeight * ratio);
  let height = width / ratio;
  const scale = Math.min(1, MAX_PRINT_SIZE / Math.max(width, height));
  width *= scale;
  height *= scale;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.round(height);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

async function uploadCanvas(canvas: HTMLCanvasElement, name: string) {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", 0.95)
  );
  if (!blob) throw new Error("Không tạo được ảnh thiết kế");
  const res = await uploadImage(new File([blob], name, { type: blob.type }));
  if (!res.success || !res.data) throw new Error(errorText(res));
  return res.data;
}

export default function TShirtDesigner({
  productId,
  productOptionValueId,
}: TShirtDesignerProps) {
  const router = useRouter();
  const [currentSide, setCurrentSide] = useState<Side>("front");
  const [shirtImageBySide, setShirtImageBySide] = useState<
    Record<Side, string>
  >({
    front: "",
    back: "",
    leftSleeve: "",
    rightSleeve: "",
  });
  const [background, setBackground] = useState<{
    url: string;
    image: HTMLImageElement;
  } | null>(null);
  const imageLoading = !!shirtImageBySide[currentSide] &&
    background?.url !== shirtImageBySide[currentSide];
  const dragRef = useRef<Drag | null>(null);

  const [sideDecorations, setSideDecorations] = useState<
    Record<Side, Decoration[]>
  >({
    front: [],
    back: [],
    leftSleeve: [],
    rightSleeve: [],
  });
  // Hình và nền của mặt áo đang hiển thị.
  const shirtImage = shirtImageBySide[currentSide];
  const decorations = sideDecorations[currentSide];
  const setDecorations = (
    next: Decoration[] | ((prev: Decoration[]) => Decoration[])
  ) =>
    setSideDecorations((prev) => ({
      ...prev,
      [currentSide]:
        typeof next === "function" ? next(prev[currentSide]) : next,
    }));
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [canvasCursor, setCanvasCursor] = useState<string>("default");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [name, setName] = useState("Thiết kế của tôi");
  const [savingDesign, setSavingDesign] = useState(false);
  const [text, setText] = useState("");
  const [textColor, setTextColor] = useState("#111111");
  const [textFont, setTextFont] = useState(FONTS[0].variable);
  // Image library states
  const [suggestedImages, setSuggestedImages] = useState<
    Array<{ id?: string; url: string; name: string }>
  >([]);
  const [loadingSampleImages, setLoadingSampleImages] = useState(false);

  // Track the order of sides based on API response
  const [sideOrder, setSideOrder] = useState<Side[]>([]);

  // Store template IDs for each side from API response
  const [sideTemplateIds, setSideTemplateIds] = useState<
    Record<Side, string | null>
  >({
    front: null,
    back: null,
    leftSleeve: null,
    rightSleeve: null,
  });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const selectedDecoration = decorations.find((d) => d.id === selectedId);

  // Helper function to map printAreaName to side
  const mapPrintAreaToSide = (
    printAreaName: string,
    index: number = 0
  ): Side => {
    const name = printAreaName?.toLowerCase().trim() || "";

    // Exact matching for Vietnamese printAreaName from API
    if (name === "mặt trước" || name === "front") {
      return "front";
    } else if (name === "mặt sau" || name === "back") {
      return "back";
    } else if (
      name === "tay trái" ||
      name === "left sleeve" ||
      name === "left"
    ) {
      return "leftSleeve";
    } else if (
      name === "tay phải" ||
      name === "right sleeve" ||
      name === "right"
    ) {
      return "rightSleeve";
    }

    // Fallback to partial matching for variations
    if (
      name.includes("mặt trước") ||
      name.includes("front") ||
      name.includes("trước") ||
      name.includes("chest") ||
      name.includes("ngực") ||
      name.includes("breast")
    ) {
      return "front";
    } else if (
      name.includes("mặt sau") ||
      name.includes("back") ||
      name.includes("sau") ||
      name.includes("rear") ||
      name.includes("lưng") ||
      name.includes("spine")
    ) {
      return "back";
    } else if (
      name.includes("tay trái") ||
      name.includes("left") ||
      name.includes("left sleeve") ||
      name.includes("cánh tay trái") ||
      name.includes("left arm")
    ) {
      return "leftSleeve";
    } else if (
      name.includes("tay phải") ||
      name.includes("right") ||
      name.includes("right sleeve") ||
      name.includes("cánh tay phải") ||
      name.includes("right arm")
    ) {
      return "rightSleeve";
    }

    // If no specific side found, try to infer from index
    const fallbackSides: Side[] = [
      "front",
      "back",
      "leftSleeve",
      "rightSleeve",
    ];
    const fallbackSide = fallbackSides[index] || "front";
    return fallbackSide;
  };

  // Tải ảnh nền của mặt áo đang chọn
  useEffect(() => {
    if (!shirtImage) return;
    let active = true;
    loadImage(shirtImage)
      .then((image) => active && setBackground({ url: shirtImage, image }))
      .catch((e: Error) => active && toast.error(e.message));
    return () => {
      active = false;
    };
  }, [shirtImage]);

  const loadSampleImages = async () => {
    setLoadingSampleImages(true);
    const res = await getSampleImages();
    if (res.success && res.data) {
      setSuggestedImages(
        res.data.map((image, index) => ({
          id: image.sampleImageId,
          url: image.imageUrl,
          name: `Hình ${index + 1}`,
        }))
      );
    } else {
      toast.error("Không tải được kho hình có sẵn");
    }
    setLoadingSampleImages(false);
  };

  useEffect(() => {
    loadSampleImages();
  }, []);

  // Các mặt áo có thể in, lấy từ mẫu in của sản phẩm
  useEffect(() => {
    let active = true;
    getTemplatesByProduct(productId, productOptionValueId).then(
      (res) => {
        if (!active) return;
        const items = res.data ?? [];
        if (items.length === 0) {
          toast.error("Màu áo này hiện chưa nhận in");
          return;
        }
        const images = { ...EMPTY_IMAGES };
        const ids = { ...NO_TEMPLATES };
        const order: Side[] = [];
        items.forEach((item, index) => {
          const side = mapPrintAreaToSide(item.printAreaName, index);
          if (ids[side]) return;
          images[side] = item.imageUrl;
          ids[side] = item.id;
          order.push(side);
        });
        order.sort((a, b) => SIDES.indexOf(a) - SIDES.indexOf(b));
        setShirtImageBySide(images);
        setSideTemplateIds(ids);
        setSideOrder(order);
        setCurrentSide(order[0]);
      }
    );
    return () => {
      active = false;
    };
  }, [productId, productOptionValueId]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || background?.url !== shirtImage) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, EDITOR_SIZE, EDITOR_SIZE);
    ctx.drawImage(background.image, 0, 0, EDITOR_SIZE, EDITOR_SIZE);
    for (const dec of sideDecorations[currentSide]) {
      if (!dec.visible) continue;
      ctx.save();
      ctx.translate(dec.x, dec.y);
      ctx.rotate((dec.rotation * Math.PI) / 180);
      drawDecoration(ctx, dec);
      if (dec.id === selectedId) drawSelection(ctx, dec);
      ctx.restore();
    }
  }, [sideDecorations, currentSide, selectedId, background, shirtImage]);

  const canvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) * EDITOR_SIZE) / rect.width,
      y: ((e.clientY - rect.top) * EDITOR_SIZE) / rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = canvasPoint(e);
    const editable = decorations.filter((d) => d.visible && !d.locked);
    const selected = editable.find((d) => d.id === selectedId);
    const handle = selected && findHandle(selected, x, y);
    if (selected && handle) {
      dragRef.current = { kind: "resize", start: selected, handle };
    } else {
      const hit = editable.filter((d) => isInside(d, x, y)).pop();
      setSelectedId(hit?.id ?? null);
      if (!hit) return;
      dragRef.current = { kind: "move", start: hit, x, y };
    }
    // Nhờ capture, kéo ra ngoài khung rồi quay lại vẫn tiếp tục được.
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = canvasPoint(e);
    const drag = dragRef.current;
    if (!drag) {
      const selected = decorations.find((d) => d.id === selectedId && !d.locked);
      const handle = selected && findHandle(selected, x, y);
      setCanvasCursor(
        handle?.cursor ??
          (selected && isInside(selected, x, y) ? "move" : "default")
      );
      return;
    }
    const change =
      drag.kind === "move"
        ? {
            // Giữ tâm hình trong khung để không kéo mất hình.
            x: clamp(drag.start.x + x - drag.x, 0, EDITOR_SIZE),
            y: clamp(drag.start.y + y - drag.y, 0, EDITOR_SIZE),
          }
        : resizeDecoration(drag.start, drag.handle, x, y);
    setDecorations((prev) =>
      prev.map((d) => (d.id === drag.start.id ? { ...d, ...change } : d))
    );
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const addImageDecoration = async (
    url: string,
    name: string,
    sampleImageId?: string
  ) => {
    setUploadingImage(true);
    try {
      const image = await loadImage(url, "Không mở được hình này, hãy thử hình khác");
      const scale = Math.min(
        1,
        200 / Math.max(image.naturalWidth, image.naturalHeight)
      );
      const added: Decoration = {
        id: Date.now() + Math.random(),
        type: "image",
        imageUrl: url,
        imageElement: image,
        x: EDITOR_SIZE / 2,
        y: EDITOR_SIZE / 2,
        width: image.naturalWidth * scale,
        height: image.naturalHeight * scale,
        originalAspectRatio: image.naturalWidth / image.naturalHeight,
        rotation: 0,
        visible: true,
        locked: false,
        shadow: false,
        opacity: 1,
        name,
        sampleImageId,
      };
      setDecorations((prev) => [...prev, added]);
      setSelectedId(added.id);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDecorationImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // để chọn lại đúng file cũ vẫn chạy
    if (!file) return;
    if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) {
      toast.error("Chỉ hỗ trợ ảnh PNG, JPG, WebP hoặc GIF");
      return;
    }
    setUploadingImage(true);
    const reader = new FileReader();
    reader.onload = () => addImageDecoration(reader.result as string, file.name);
    reader.onerror = () => {
      setUploadingImage(false);
      toast.error("Không đọc được file ảnh");
    };
    reader.readAsDataURL(file);
  };

  const addText = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    await addImageDecoration(await renderText(value, textFont, textColor), value);
    setText("");
  };

  const toggleVisibility = (id: number) => {
    setDecorations(
      decorations.map((d) =>
        d.id === id ? { ...d, visible: !d.visible } : d
      )
    );
  };

  const toggleLock = (id: number) => {
    setDecorations(
      decorations.map((d) => (d.id === id ? { ...d, locked: !d.locked } : d))
    );
  };

  const deleteDecoration = (id: number) => {
    setDecorations(decorations.filter((d) => d.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  const moveLayer = (id: number, direction: "up" | "down") => {
    const index = decorations.findIndex((d) => d.id === id);
    if (direction === "up" && index < decorations.length - 1) {
      const newDecorations = [...decorations];
      [newDecorations[index], newDecorations[index + 1]] = [
        newDecorations[index + 1],
        newDecorations[index],
      ];
      setDecorations(newDecorations);
    } else if (direction === "down" && index > 0) {
      const newDecorations = [...decorations];
      [newDecorations[index], newDecorations[index - 1]] = [
        newDecorations[index - 1],
        newDecorations[index],
      ];
      setDecorations(newDecorations);
    }
  };

  const updateProperty = <K extends keyof ImageDecoration>(
    property: K,
    value: any
  ) => {
    setDecorations(
      decorations.map((d) =>
        d.id === selectedId ? ({ ...d, [property]: value } as Decoration) : d
      )
    );
  };

  const saveDesign = async () => {
    const sides = sideOrder.filter((side) => sideTemplateIds[side]);
    const images = sides.flatMap((side) =>
      sideDecorations[side].filter((d) => d.visible)
    );
    if (images.length === 0) {
      toast.error("Hãy thêm ít nhất một hình vào áo trước khi lưu");
      return;
    }

    setSavingDesign(true);
    try {
      const icons = [];
      for (const image of images) {
        icons.push({
          imageUrl: await uploadCanvas(renderPrintImage(image), "print"),
          sampleImageId: image.sampleImageId,
        });
      }
      const templates = [];
      for (const side of sides) {
        const preview = await renderSide(
          shirtImageBySide[side],
          sideDecorations[side]
        );
        templates.push({
          templateId: sideTemplateIds[side]!,
          designImageUrl: await uploadCanvas(preview, side),
        });
      }

      const res = await createProductDesign({
        productId,
        productOptionValueId,
        name: name.trim() || "Thiết kế của tôi",
        icons,
        templates,
      });
      if (!res.success || !res.data) throw new Error(errorText(res));
      toast.success("Đã lưu thiết kế! Chọn size và số lượng để đặt in.");
      router.push(`/account/designs/${res.data}`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Không lưu được thiết kế");
      setSavingDesign(false);
    }
  };

  // Helper function to get side label
  const getSideLabel = (side: Side): string => {
    switch (side) {
      case "front":
        return "Mặt trước";
      case "back":
        return "Mặt sau";
      case "leftSleeve":
        return "Tay trái";
      case "rightSleeve":
        return "Tay phải";
      default:
        return "Mặt trước";
    }
  };

  return (
    <div className="w-full h-full bg-gray-50 flex flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
      <div className="order-2 w-full bg-white border-r flex-shrink-0 flex flex-col overflow-hidden lg:order-none lg:w-64">
        <div className="p-4 flex-shrink-0">
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleDecorationImageUpload}
            className="hidden"
            id="decoration-image-upload"
          />
          <Button
            className="w-full"
            disabled={uploadingImage}
            onClick={() => document.getElementById("decoration-image-upload")?.click()}
          >
            <Upload size={16} /> {uploadingImage ? "Đang tải..." : "Tải hình lên"}
          </Button>

          <form onSubmit={addText} className="mt-4 space-y-2 border-t pt-4">
            <label htmlFor="design-text" className="text-sm font-semibold">Thêm chữ</label>
            <Input
              id="design-text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={40}
              placeholder="Nhập chữ muốn in"
              style={{ fontFamily: `var(${textFont})` }}
            />
            <div className="flex gap-2">
              <select
                value={textFont}
                onChange={(e) => setTextFont(e.target.value)}
                aria-label="Kiểu chữ"
                className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm"
              >
                {FONTS.map((f) => (
                  <option key={f.variable} value={f.variable}>{f.label}</option>
                ))}
              </select>
              <input
                type="color"
                value={textColor}
                onChange={(e) => setTextColor(e.target.value)}
                aria-label="Màu chữ"
                className="h-9 w-10 cursor-pointer rounded-md border border-input bg-background p-1"
              />
              <Button type="submit" variant="outline" size="icon" disabled={!text.trim() || uploadingImage} aria-label="Thêm chữ vào áo">
                <Type size={16} />
              </Button>
            </div>
          </form>
        </div>

        {/* Image Library - Suggested Images */}
        <div className="flex-1 overflow-hidden flex flex-col px-4 pb-4 min-h-0">
          <div className="flex items-center justify-between mb-3 flex-shrink-0">
            <div className="flex items-center gap-2">
              <ImageIcon size={16} className="text-primary" />
              <h3 className="font-semibold text-sm">
                Hình có sẵn
              </h3>
              {loadingSampleImages && (
                <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              )}
            </div>
          </div>
          {loadingSampleImages ? (
            <div className="text-center py-8 text-gray-400 text-xs bg-gray-50 rounded-lg border border-dashed border-gray-300">
              <div className="flex flex-col items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                <span>Đang tải ảnh mẫu...</span>
              </div>
            </div>
          ) : suggestedImages.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-xs bg-gray-50 rounded-lg border border-dashed border-gray-300 flex flex-col items-center gap-2">
              <ImageIcon size={24} className="text-gray-300" />
              <span>Chưa có hình có sẵn</span>
            </div>
          ) : (
            <div className="overflow-y-auto flex-1 min-h-0 pr-2 -mr-2">
              <div className="grid grid-cols-4 gap-3 content-start pb-2 lg:grid-cols-2">
                {suggestedImages.map((img, index) => {
                  return (
                    <button
                      key={img.id || index}
                      onClick={() => {
                        addImageDecoration(img.url, img.name, img.id);
                      }}
                      className="aspect-square rounded-lg overflow-hidden border-2 border-gray-200 hover:border-primary transition-all hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] group relative flex-shrink-0"
                      style={{
                        backgroundColor: "#ffffff",
                        backgroundImage: `
                          linear-gradient(45deg, #f3f4f6 25%, transparent 25%),
                          linear-gradient(-45deg, #f3f4f6 25%, transparent 25%),
                          linear-gradient(45deg, transparent 75%, #f3f4f6 75%),
                          linear-gradient(-45deg, transparent 75%, #f3f4f6 75%)
                        `,
                        backgroundSize: "16px 16px",
                        backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
                      }}
                      title={`${img.name}`}
                    >
                      {/* Image Container with proper z-index */}
                      <div className="absolute inset-0 flex items-center justify-center p-2 z-0">
                        <img
                          src={img.url}
                          alt={img.name}
                          className="max-w-full max-h-full object-contain block"
                          style={{ 
                            display: 'block',
                            maxWidth: '100%',
                            maxHeight: '100%'
                          }}
                        />
                      </div>

                      {/* Hover overlay with higher z-index */}
                      <div className="absolute inset-0 bg-opacity-0 group-hover:bg-opacity-20 transition-all flex items-center justify-center pointer-events-none z-10">
                        <span className="text-white opacity-0 group-hover:opacity-100 text-xs font-semibold bg-primary px-3 py-1 rounded-full transform scale-75 group-hover:scale-100 transition-transform shadow-lg pointer-events-none">
                          + Thêm
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="order-1 flex flex-col min-w-0 lg:order-none lg:flex-1">
        <div className="bg-white border-b p-3 flex items-center justify-between gap-4 flex-shrink-0">
          <div className="flex items-center gap-3">
            <h1 className="sr-only">Thiết kế áo</h1>
            <div className="flex items-center gap-2">
              {/* Dropdown selector for sides */}
              <div className="relative">
                <select
                  value={currentSide}
                  onChange={(e) => {
                    setSelectedId(null);
                    setCurrentSide(e.target.value as Side);
                  }}
                  className="px-3 py-1.5 rounded text-sm border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-ring  appearance-none pr-8"
                  disabled={sideOrder.length === 0}
                >
                  {sideOrder.map((side) => (
                    <option key={side} value={side}>
                      {getSideLabel(side)}
                    </option>
                  ))}
                </select>
                {/* Custom dropdown arrow */}
                <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                  <svg
                    className="w-4 h-4 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </div>
              </div>

              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={100}
                aria-label="Tên thiết kế"
                className="w-32 rounded border border-gray-300 px-3 py-1.5 text-sm sm:w-56"
              />
            </div>
          </div>
          <Button onClick={saveDesign} disabled={savingDesign} className="shrink-0">
            {savingDesign ? "Đang lưu..." : "Lưu"}
          </Button>
        </div>

        <div className="flex-1 p-4 overflow-hidden flex items-center justify-center bg-muted min-h-0 min-w-0 flex-shrink-0 relative">
          {imageLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-80 z-10">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-gray-600 font-medium">
                  Đang tải hình ảnh...
                </p>
              </div>
            </div>
          )}
          <canvas
            ref={canvasRef}
            width={615}
            height={615}
            className="bg-white rounded shadow flex-shrink-0"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{
              touchAction: "none",
              cursor: canvasCursor,
              width: "min(615px, 100%)",
              aspectRatio: "1",
            }}
          />
        </div>
      </div>

      <div className="order-3 w-full bg-white border-l flex-shrink-0 lg:order-none lg:w-64 lg:overflow-y-auto">
        <div className="p-4">
          <h2 className="mb-3 text-sm font-semibold">Các lớp trên {getSideLabel(currentSide).toLowerCase()}</h2>

          <div className="space-y-2 mb-4">
            {[...decorations].reverse().map((dec, reversedIndex) => {
              const actualIndex = decorations.length - 1 - reversedIndex;
              return (
                <div
                  key={dec.id}
                  className={`p-2 border-2 rounded flex items-center gap-2 cursor-pointer transition ${
                    selectedId === dec.id
                      ? "border-primary bg-primary/5"
                      : "bg-gray-50 hover:bg-gray-100"
                  }`}
                  onClick={() => setSelectedId(dec.id)}
                >
                                    <span className="flex-1 text-sm font-medium truncate">
                    {dec.name}
                  </span>

                  <button
                    aria-label="Đưa lên trên" title="Đưa lên trên"
                    onClick={(e) => {
                      e.stopPropagation();
                      moveLayer(dec.id, "up");
                    }}
                    disabled={actualIndex === decorations.length - 1}
                    className="p-1 hover:bg-gray-300 rounded disabled:opacity-30 transition"
                  >
                    <MoveUp size={14} />
                  </button>

                  <button
                    aria-label="Đưa xuống dưới" title="Đưa xuống dưới"
                    onClick={(e) => {
                      e.stopPropagation();
                      moveLayer(dec.id, "down");
                    }}
                    disabled={actualIndex === 0}
                    className="p-1 hover:bg-gray-300 rounded disabled:opacity-30 transition"
                  >
                    <MoveDown size={14} />
                  </button>

                  <button
                    aria-label="Ẩn hoặc hiện" title="Ẩn hoặc hiện"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleVisibility(dec.id);
                    }}
                    className="p-1 hover:bg-gray-300 rounded transition"
                  >
                    {dec.visible ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>

                  <button
                    aria-label="Khoá hoặc mở khoá" title="Khoá hoặc mở khoá"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleLock(dec.id);
                    }}
                    className="p-1 hover:bg-gray-300 rounded transition"
                  >
                    {dec.locked ? <Lock size={14} /> : <Unlock size={14} />}
                  </button>

                  <button
                    aria-label="Xoá" title="Xoá"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteDecoration(dec.id);
                    }}
                    className="p-1 hover:bg-red-200 rounded text-red-600 transition"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              );
            })}

            {decorations.length === 0 && (
              <div className="text-center py-8 text-gray-400 text-sm">
                Chưa có hình nào.
                <br />
                Tải hình, thêm chữ hoặc chọn hình có sẵn.
              </div>
            )}

          </div>

          {selectedDecoration && (
            <div className="border-t-2 pt-4">
              <h3 className="mb-3 text-sm font-semibold">Chỉnh hình đang chọn</h3>

              <div className="space-y-3">
                <div>
                  <label htmlFor="design-size" className="text-sm font-semibold block mb-1">Cỡ hình</label>
                  <input
                    id="design-size"
                    type="range"
                    min="30"
                    max="500"
                    value={Math.round(selectedDecoration.width)}
                    onChange={(e) => {
                      // Đổi cỡ giữ nguyên tỉ lệ. Muốn kéo méo thì dùng nút ở cạnh hình.
                      const width = Number(e.target.value);
                      setDecorations(
                        decorations.map((d) =>
                          d.id === selectedId ? { ...d, width, height: (d.height * width) / d.width } : d
                        )
                      );
                    }}
                    className="w-full"
                    disabled={selectedDecoration.locked}
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold block mb-1">
                    Xoay: {Math.round(selectedDecoration.rotation)}°
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={selectedDecoration.rotation}
                    onChange={(e) =>
                      updateProperty("rotation", parseInt(e.target.value))
                    }
                    className="w-full"
                    disabled={selectedDecoration.locked}
                  />
                </div>

                <div>
                  <label className="text-sm font-semibold block mb-1">
                    Độ đậm:{" "}
                    {Math.round(selectedDecoration.opacity * 100)}%
                  </label>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={selectedDecoration.opacity * 100}
                    onChange={(e) =>
                      updateProperty(
                        "opacity",
                        parseInt(e.target.value) / 100
                      )
                    }
                    className="w-full"
                    disabled={selectedDecoration.locked}
                  />
                </div>

                <div>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedDecoration.shadow}
                      onChange={(e) =>
                        updateProperty("shadow", e.target.checked)
                      }
                      disabled={selectedDecoration.locked}
                    />
                    <span className="text-sm font-semibold">Bóng đổ</span>
                  </label>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
