import {
  IconAdjustmentsHorizontal, IconAlertTriangle, IconArrowDown, IconArrowLeft, IconArrowRight, IconArrowUp, IconBox,
  IconBrandFacebook, IconBrandInstagram, IconBrandTiktok, IconBrandWhatsapp, IconBrush, IconBuildingStore,
  IconBuildingWarehouse, IconCalendar, IconCandle, IconCash, IconCategory, IconCheck, IconChevronDown, IconChevronLeft,
  IconChevronRight, IconCircleCheck, IconCircleX, IconClock, IconCopy, IconCreditCard, IconDiscount2, IconDownload,
  IconExternalLink, IconEye, IconEyeOff, IconFileText, IconFilter, IconFlame, IconGift, IconGripVertical, IconHandStop,
  IconHeart, IconHistory, IconHome, IconInfoCircle, IconLayoutDashboard, IconLayoutGrid, IconLeaf, IconListDetails,
  IconLock, IconLogout, IconMail, IconMailbox, IconMapPin, IconMenu2, IconMessage, IconMinus, IconMoon, IconPackage,
  IconPalette, IconPencil, IconPhone, IconPhoto, IconPlus, IconQuestionMark, IconQuote, IconReceipt, IconRefresh,
  IconSearch, IconSettings, IconShape, IconShieldLock, IconShoppingBag, IconSlideshow, IconSparkles, IconStar,
  IconStarFilled, IconSun, IconTags, IconTicket, IconTrash, IconTruck, IconUpload, IconUser, IconUsers, IconWorld, IconX,
  type Icon,
} from "@tabler/icons-react";

const ICONOS: Record<string, Icon> = {
  // tienda
  bolsa: IconShoppingBag, usuario: IconUser, buscar: IconSearch, menu: IconMenu2, cerrar: IconX, luna: IconMoon, sol: IconSun,
  whatsapp: IconBrandWhatsapp, instagram: IconBrandInstagram, facebook: IconBrandFacebook, tiktok: IconBrandTiktok,
  email: IconMail, telefono: IconPhone, ubicacion: IconMapPin, reloj: IconClock, hand: IconHandStop, leaf: IconLeaf,
  truck: IconTruck, lock: IconLock, flame: IconFlame, shapes: IconShape, gift: IconGift, calendar: IconCalendar,
  derecha: IconChevronRight, izquierda: IconChevronLeft, abajo: IconChevronDown, mas: IconPlus, menos: IconMinus,
  borrar: IconTrash, filtros: IconAdjustmentsHorizontal, check: IconCheck, alerta: IconAlertTriangle, info: IconInfoCircle,
  estrella: IconStarFilled, estrella_vacia: IconStar, vela: IconCandle, brillo: IconSparkles, corazon: IconHeart,
  pincel: IconBrush, paleta: IconPalette, efectivo: IconCash, tarjeta: IconCreditCard, tienda: IconBuildingStore,
  flecha_izq: IconArrowLeft, flecha_der: IconArrowRight, mundo: IconWorld, caja: IconBox,
  // panel
  inicio: IconLayoutDashboard, pedidos: IconReceipt, clientes: IconUsers, mensajes: IconMessage, productos: IconPackage,
  categorias: IconCategory, atributos: IconTags, inventario: IconBuildingWarehouse, promociones: IconDiscount2,
  cupones: IconTicket, suscriptores: IconMailbox, contenido: IconLayoutGrid, configuracion: IconSettings,
  usuarios: IconShieldLock, auditoria: IconHistory, editar: IconPencil, copiar: IconCopy, ver: IconEye, ocultar: IconEyeOff,
  salir: IconLogout, externo: IconExternalLink, subir: IconUpload, foto: IconPhoto, arrastrar: IconGripVertical,
  arriba: IconArrowUp, bajar: IconArrowDown, descargar: IconDownload, filtro: IconFilter, ok: IconCircleCheck,
  no: IconCircleX, actualizar: IconRefresh, archivo: IconFileText, pregunta: IconQuestionMark, cita: IconQuote,
  banner: IconSlideshow, lista: IconListDetails, casa: IconHome,
};

export type NombreIcono = keyof typeof ICONOS;

export function Icono({
  nombre,
  tamano = 20,
  className,
  trazo = 1.6,
  titulo,
}: {
  nombre: string;
  tamano?: number;
  className?: string;
  trazo?: number;
  titulo?: string;
}) {
  const Componente = ICONOS[nombre] ?? IconSparkles;
  return (
    <Componente
      size={tamano}
      stroke={trazo}
      className={className}
      aria-hidden={titulo ? undefined : true}
      aria-label={titulo}
      role={titulo ? "img" : undefined}
    />
  );
}
