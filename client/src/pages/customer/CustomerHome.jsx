import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate, useLocation, Link } from 'react-router-dom';

// Assets
import slideImg from '../../assets/slide.jpg';
import mbbcLogo from '../../assets/logo MBBC.png';

// Service API Backend
import { getProducts } from '../../services/productApi';
import { getPublicCategories } from '../../services/categoryApi';
import { getPublicPromotions } from '../../services/promotionApi';
import { useCart } from '../../context/CartContext';
import StoreModals from '../../components/common/StoreModals';

// ============================================
// ICONS (Clean, Precision SVG)
// ============================================
const SearchIcon = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
  </svg>
);

const UserIcon = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
  </svg>
);

const CartWireIcon = ({ className = 'w-5 h-5' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
  </svg>
);

const HeartIcon = ({ filled }) => (
  <svg className="w-4 h-4" fill={filled ? '#ef4444' : 'none'} stroke={filled ? '#ef4444' : 'currentColor'} strokeWidth={1.6} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
  </svg>
);

const ChevronDownIcon = ({ className = 'w-3 h-3' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
  </svg>
);

const BigChevronDownIcon = () => (
  <svg className="w-6 h-6 text-neutral-400 hover:text-black transition-colors" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
  </svg>
);

const CloseIcon = () => (
  <svg className="w-5 h-5 text-neutral-800" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const OrderBoxIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
  </svg>
);

const ReviewStarIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="currentColor" stroke="currentColor" strokeWidth={1} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
  </svg>
);

const ShieldAdminIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
  </svg>
);

const LogoutIcon = ({ className = 'w-3.5 h-3.5' }) => (
  <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
  </svg>
);

// Format VND currency
const formatPrice = (val) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val);
};

// ============================================
// COMPONENT CHÍNH
// ============================================
const CustomerHome = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // About Us Active Tab ('story' | 'philosophy' | 'stores')
  const [activeAboutTab, setActiveAboutTab] = useState('story');

  // Header Hover & Scroll State
  const [isHeaderHovered, setIsHeaderHovered] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  // Search Popover State (Hình 1)
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  // Cart & Global State từ CartContext
  const {
    cart,
    addToCart,
    totalCartCount,
    setIsCartOpen,
    setIsMyOrdersOpen,
    setIsMyReviewsOpen,
    setIsMyReturnsOpen,
    setActiveFooterModal,
    showToast,
  } = useCart();

  // Product Filter & QuickView State
  const [products, setProducts] = useState([]);
  const [activeCategories, setActiveCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [visibleLimit, setVisibleLimit] = useState(10);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [wishlist, setWishlist] = useState([]);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [quickViewSize, setQuickViewSize] = useState('M');
  const [quickViewColor, setQuickViewColor] = useState('Đen');
  const [activePromotions, setActivePromotions] = useState([]);

  const searchBoxRef = useRef(null);

  // Tải danh sách khuyến mãi đang hoạt động để hiển thị badge giảm giá và giá sale
  useEffect(() => {
    const fetchPromos = async () => {
      try {
        const res = await getPublicPromotions();
        if (res.data?.success && Array.isArray(res.data.data?.promotions)) {
          setActivePromotions(res.data.data.promotions.filter((p) => p.computedStatus === 'active'));
        }
      } catch (err) {
        console.error('Lỗi tải khuyến mãi CustomerHome:', err);
      }
    };
    fetchPromos();
  }, []);

  // Tính ưu đãi tốt nhất áp dụng cho 1 sản phẩm
  const getProductDiscount = useCallback((prod) => {
    if (!prod || !activePromotions.length) return null;
    const prodId = (prod._id || prod.id)?.toString();
    const prodCat = (prod.category || '').trim().toLowerCase();

    const matched = activePromotions.filter((p) => {
      if (p.scope === 'order') return false;
      if (p.minOrderValue && prod.price < p.minOrderValue) return false;
      if (Array.isArray(p.applicableProducts) && p.applicableProducts.length > 0) {
        const hasProd = p.applicableProducts.some(
          (item) => (typeof item === 'string' ? item : (item._id || item.id))?.toString() === prodId
        );
        if (hasProd) return true;
      }
      if (Array.isArray(p.applicableCategories) && p.applicableCategories.length > 0) {
        const hasCat = p.applicableCategories.some(
          (c) => (c || '').trim().toLowerCase() === prodCat
        );
        if (hasCat) return true;
      }
      return false;
    });

    if (matched.length === 0) return null;

    let best = null;
    let maxDisc = 0;
    matched.forEach((p) => {
      let disc = 0;
      if (p.discountType === 'percentage') {
        disc = Math.round((prod.price * p.discountValue) / 100);
        if (p.maxDiscount && disc > p.maxDiscount) disc = p.maxDiscount;
      } else {
        disc = p.discountValue;
      }
      disc = Math.min(disc, prod.price);
      if (disc > maxDisc) {
        maxDisc = disc;
        best = { promo: p, discountAmount: disc, finalPrice: Math.max(0, prod.price - disc) };
      }
    });

    return best;
  }, [activePromotions]);

  // Tải danh sách danh mục đang hoạt động từ Backend (ẩn danh mục đã bị khóa)
  useEffect(() => {
    const fetchActiveCategories = async () => {
      try {
        const res = await getPublicCategories();
        const cats = res.data?.data?.categories || (Array.isArray(res.data?.data) ? res.data.data : null);
        if (Array.isArray(cats) && cats.length > 0) {
          setActiveCategories(cats.map((c) => (typeof c === 'string' ? c : c.name)));
        }
      } catch (err) {
        console.error('Lỗi khi tải danh mục active:', err);
      }
    };
    fetchActiveCategories();
  }, []);

  // Danh mục tabs động (chỉ hiển thị các danh mục đang hoạt động)
  const categoryTabs = useMemo(() => {
    if (activeCategories.length > 0) {
      return ['ALL', ...activeCategories];
    }
    return ['ALL', 'TOPS', 'OUTWEAR', 'BOTTOMS', 'ACCESSORIES'];
  }, [activeCategories]);

  // Dropdown menu CỬA HÀNG động (lấy trực tiếp từ DB, chỉ fallback nếu DB rỗng)
  const shopDropdownItems = useMemo(() => {
    const list =
      activeCategories.length > 0
        ? activeCategories.filter(
          (cat) =>
            cat &&
            cat.toUpperCase() !== 'NEW ARRIVALS' &&
            cat.toUpperCase() !== 'HÀNG MỚI VỀ'
        )
        : ['ÁO', 'ÁO KHOÁC', 'QUẦN', 'PHỤ KIỆN'];
    const items = list.map((cat) => ({ label: cat, filter: cat }));
    items.push({ label: 'HÀNG MỚI VỀ', filter: 'NEW ARRIVALS' });
    return items;
  }, [activeCategories]);

  // Tự động chuyển về ALL nếu danh mục đang chọn bị Admin khóa
  useEffect(() => {
    if (selectedCategory !== 'ALL' && activeCategories.length > 0) {
      const exists = activeCategories.some(
        (c) => c.toUpperCase() === selectedCategory.toUpperCase()
      );
      if (!exists) {
        setSelectedCategory('ALL');
      }
    }
  }, [activeCategories, selectedCategory]);

  // Tải danh sách sản phẩm thật từ Backend MongoDB (backend tự động ẩn sản phẩm thuộc danh mục bị khóa)
  const fetchBackendProducts = async () => {
    try {
      setIsLoading(true);
      const res = await getProducts({ limit: 100, status: 'active' });
      if (res.data?.success && Array.isArray(res.data.data?.products)) {
        setProducts(res.data.data.products);
      }
    } catch (err) {
      console.error('Lỗi khi tải sản phẩm từ backend:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchBackendProducts();
  }, []);

  // Tự động mở đúng tab & cuộn mượt khi điều hướng từ trang khác với hash (#about-story, #about-philosophy, #about-stores, #shipping-section)
  useEffect(() => {
    if (!location.hash) return;
    const hash = location.hash;
    if (hash === '#about-story') {
      setActiveAboutTab('story');
      setTimeout(() => document.getElementById('about-section')?.scrollIntoView({ behavior: 'smooth' }), 150);
    } else if (hash === '#about-philosophy') {
      setActiveAboutTab('philosophy');
      setTimeout(() => document.getElementById('about-section')?.scrollIntoView({ behavior: 'smooth' }), 150);
    } else if (hash === '#about-stores') {
      setActiveAboutTab('stores');
      setTimeout(() => document.getElementById('about-section')?.scrollIntoView({ behavior: 'smooth' }), 150);
    } else if (hash === '#about-section' || hash === '#shipping-section') {
      setTimeout(() => document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' }), 150);
    }
  }, [location.hash]);

  // Lắng nghe scroll để trượt thanh trắng
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 40) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Đóng Search Popover khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target)) {
        setSearchOpen(false);
      }
    };
    if (searchOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [searchOpen]);

  // Header active khi hover, scroll, hoặc mở search popover
  const isHeaderActive = isHeaderHovered || isScrolled || searchOpen;


  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const toggleWishlist = (id) => {
    if (wishlist.includes(id)) {
      setWishlist(wishlist.filter((item) => item !== id));
      showToast('Đã xóa khỏi danh sách yêu thích');
    } else {
      setWishlist([...wishlist, id]);
      showToast('Đã thêm vào danh sách yêu thích');
    }
  };

  const openQuickView = (product) => {
    const hasVars = Boolean(product.variants && product.variants.length > 0);
    if (hasVars) {
      const inStockVar = product.variants.find((v) => (v.stock || 0) > 0) || product.variants[0];
      setQuickViewSize(inStockVar?.size || product.variants[0]?.size || 'M');
      setQuickViewColor(inStockVar?.color || product.variants[0]?.color || 'Đen');
    } else {
      setQuickViewSize('M');
      setQuickViewColor('');
    }
    setQuickViewProduct(product);
  };


  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Reset số lượng hiển thị khi đổi danh mục
  useEffect(() => {
    setVisibleLimit(10);
  }, [selectedCategory]);

  // Lọc sản phẩm thật theo danh mục và từ khóa tìm kiếm (chỉ hiển thị sản phẩm đang bán)
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      // Loại bỏ các sản phẩm có trạng thái ngừng bán
      if (p.status && p.status !== 'active') return false;

      const pCat = (p.category || '').toUpperCase().trim();
      const matchCat =
        selectedCategory === 'ALL' ||
        pCat === selectedCategory.toUpperCase();
      const matchSearch =
        !searchQuery.trim() ||
        p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        pCat.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [products, selectedCategory, searchQuery]);

  const displayedProducts = useMemo(() => {
    return filteredProducts.slice(0, visibleLimit);
  }, [filteredProducts, visibleLimit]);

  return (
    <div className="min-h-screen bg-white text-black font-['Montserrat',sans-serif] antialiased">

      {/* ========================================================= */}
      {/* HEADER BACYKISM CHUẨN (HÌNH 2): LOGO TRÁI, MENU GIỮA, ICONS PHẢI */}
      {/* Lúc chưa hover: chữ trắng nổi trên banner. Lúc hover: trượt trắng chữ đen */}
      {/* ========================================================= */}
      <header
        onMouseEnter={() => setIsHeaderHovered(true)}
        onMouseLeave={() => setIsHeaderHovered(false)}
        className={`fixed top-0 left-0 w-full z-50 transition-all duration-300 ease-out ${isHeaderActive
          ? 'bg-white text-black shadow-[0_4px_20px_rgba(0,0,0,0.06)] border-b border-neutral-100 translate-y-0'
          : 'bg-transparent text-white border-b border-transparent'
          }`}
      >
        <div className="w-full px-6 sm:px-10 lg:px-14 xl:px-16 flex items-center justify-between h-20 sm:h-22">

          {/* CỘT TRÁI: LOGO BÊN TRÁI (KHÔNG CÒN KHUNG NỀN ĐEN, TĂNG KÍCH THƯỚC TO ĐẸP) */}
          <div
            className="flex items-center gap-3 cursor-pointer shrink-0 py-1"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <img
              src={mbbcLogo}
              alt="M.B.B.C Logo"
              className="h-9 sm:h-11 md:h-12 w-auto object-contain transition-transform duration-300 hover:scale-105"
            />
            <span
              className={`font-brand text-2xl sm:text-[26px] md:text-3xl uppercase transition-colors select-none ${isHeaderActive ? 'text-black' : 'text-white'
                }`}
            >
              M.B.B.C
            </span>
          </div>

          {/* CỘT GIỮA: MENU NAVIGATION (VỀ CHÚNG TÔI ⌵, CỬA HÀNG ⌵, GIAO HÀNG TOÀN QUỐC ⌵, ƯU ĐÃI) */}
          <nav className="hidden md:flex items-center gap-8 lg:gap-12" aria-label="Menu chính">

            {/* VỀ CHÚNG TÔI */}
            <div className="group relative py-2">
              <button
                onClick={() => {
                  document.getElementById('about-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`text-[12px] sm:text-[13px] font-bold tracking-[0.12em] uppercase transition-colors flex items-center gap-1 focus:outline-none ${isHeaderActive ? 'text-black hover:text-neutral-600' : 'text-white hover:text-white/80'
                  }`}
              >
                <span>VỀ CHÚNG TÔI</span>
                <ChevronDownIcon className="w-3 h-3 transition-transform duration-200 group-hover:rotate-180" />
              </button>

              <div className="absolute top-full left-0 pt-2 z-50 opacity-0 invisible pointer-events-none -translate-y-1.5 group-hover:opacity-100 group-hover:visible group-hover:pointer-events-auto group-hover:translate-y-0 transition-all duration-200 ease-out">
                {/* Hit-box bridge giúp lướt chuột mượt mà 100% không bao giờ rớt hover */}
                <div className="absolute -top-3 left-0 right-0 h-4 bg-transparent" />
                <div className="bg-white text-black shadow-[0_12px_35px_rgba(0,0,0,0.12)] border border-neutral-100 py-3.5 px-6 min-w-[230px]">
                  {[
                    { key: 'story', label: 'CÂU CHUYỆN THƯƠNG HIỆU' },
                    { key: 'philosophy', label: 'TRIẾT LÝ PHONG CÁCH' },
                    { key: 'stores', label: 'HỆ THỐNG CỬA HÀNG' },
                  ].map((sub) => (
                    <button
                      key={sub.key}
                      onClick={() => {
                        setActiveAboutTab(sub.key);
                        document.getElementById('about-section')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="block w-full text-left py-2 text-[12px] font-bold tracking-[0.14em] uppercase text-neutral-800 hover:text-black hover:translate-x-1.5 transition-all"
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* CỬA HÀNG */}
            <div className="group relative py-2">
              <button
                onClick={() => {
                  document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`text-[12px] sm:text-[13px] font-bold tracking-[0.12em] uppercase transition-colors flex items-center gap-1 focus:outline-none ${isHeaderActive ? 'text-black hover:text-neutral-600' : 'text-white hover:text-white/80'
                  }`}
              >
                <span>CỬA HÀNG</span>
                <ChevronDownIcon className="w-3 h-3 transition-transform duration-200 group-hover:rotate-180" />
              </button>

              {/* DROPDOWN MENU */}
              <div className="absolute top-full left-0 pt-2 z-50 opacity-0 invisible pointer-events-none -translate-y-1.5 group-hover:opacity-100 group-hover:visible group-hover:pointer-events-auto group-hover:translate-y-0 transition-all duration-200 ease-out">
                {/* Hit-box bridge */}
                <div className="absolute -top-3 left-0 right-0 h-4 bg-transparent" />
                <div className="bg-white text-black shadow-[0_12px_35px_rgba(0,0,0,0.12)] border border-neutral-100 py-3.5 px-6 min-w-[210px]">
                  {shopDropdownItems.map((item) => (
                    <button
                      key={item.label}
                      onClick={() => {
                        navigate(`/category/${encodeURIComponent(item.filter)}`);
                      }}
                      className={`block w-full text-left py-2 text-[12px] font-bold tracking-[0.14em] uppercase hover:translate-x-1.5 transition-all flex items-center justify-between ${item.filter === 'NEW ARRIVALS'
                        ? 'text-[#b91c1c] hover:text-[#991b1b]'
                        : 'text-neutral-800 hover:text-black'
                        }`}
                    >
                      <span>{item.label}</span>
                      {item.filter === 'NEW ARRIVALS' && (
                        <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 bg-red-100 text-[#b91c1c] tracking-normal">
                          HOT
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* GIAO HÀNG TOÀN QUỐC */}
            <div className="group relative py-2">
              <button
                onClick={() => {
                  document.getElementById('shipping-section')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`text-[12px] sm:text-[13px] font-bold tracking-[0.12em] uppercase transition-colors flex items-center gap-1 focus:outline-none ${isHeaderActive ? 'text-black hover:text-neutral-600' : 'text-white hover:text-white/80'
                  }`}
              >
                <span>GIAO HÀNG TOÀN QUỐC</span>
                <ChevronDownIcon className="w-3 h-3 transition-transform duration-200 group-hover:rotate-180" />
              </button>

              <div className="absolute top-full left-0 pt-2 z-50 opacity-0 invisible pointer-events-none -translate-y-1.5 group-hover:opacity-100 group-hover:visible group-hover:pointer-events-auto group-hover:translate-y-0 transition-all duration-200 ease-out">
                {/* Hit-box bridge */}
                <div className="absolute -top-3 left-0 right-0 h-4 bg-transparent" />
                <div className="bg-white text-black shadow-[0_12px_35px_rgba(0,0,0,0.12)] border border-neutral-100 py-3.5 px-6 min-w-[240px]">
                  {['PHÍ SHIP ĐỒNG BỘ GHN', 'CHÍNH SÁCH ĐỔI TRẢ', 'THANH TOÁN & HÓA ĐƠN'].map((sub) => (
                    <button
                      key={sub}
                      onClick={() => {
                        document.getElementById('shipping-section')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="block w-full text-left py-2 text-[12px] font-bold tracking-[0.14em] uppercase text-neutral-800 hover:text-black hover:translate-x-1.5 transition-all"
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* ƯU ĐÃI & KHUYẾN MÃI (TRUNG TÂM VOUCHER) */}
            <Link
              to="/promotions"
              className={`text-[12px] sm:text-[13px] font-bold tracking-[0.12em] uppercase transition-colors flex items-center gap-1.5 focus:outline-none ${isHeaderActive ? 'text-red-600 hover:text-red-700' : 'text-red-400 hover:text-red-300'
                }`}
            >
              <span>ƯU ĐÃI</span>
              <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
            </Link>
          </nav>

          {/* CỘT PHẢI: CHỈ 3 ICON TỐI GIẢN (KÍNH LÚP, USER, GIỎ HÀNG CHẤM ĐỎ) - KHÔNG CHỮ, KHÔNG TIẾNG VIỆT */}
          <div className="flex items-center gap-5 sm:gap-6 shrink-0 relative" ref={searchBoxRef}>

            {/* 1. NÚT SEARCH (MỞ POPOVER CHUẨN HÌNH 1) */}
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              className={`p-1.5 transition-colors focus:outline-none ${isHeaderActive ? 'text-black hover:text-neutral-600' : 'text-white hover:text-white/80'
                }`}
              aria-label="Tìm kiếm sản phẩm"
            >
              <SearchIcon className="w-5 h-5 sm:w-5.5 sm:h-5.5" />
            </button>

            {/* POPOVER TÌM KIẾM CHUẨN HÌNH 1 (CÓ MŨI TÊN CHỈ LÊN NÚT SEARCH) */}
            {searchOpen && (
              <div className="absolute top-full right-0 mt-3 w-80 sm:w-96 bg-white text-black shadow-[0_10px_35px_rgba(0,0,0,0.15)] border border-neutral-100 p-5 z-50 animate-slide-down">
                {/* Mũi tên tam giác chỉ thẳng vào icon kính lúp */}
                <div className="absolute -top-2 right-1.5 sm:right-2 w-4 h-4 bg-white border-t border-l border-neutral-100 transform rotate-45" />

                {/* Tiêu đề TÌM KIẾM căn giữa */}
                <h4 className="text-center text-xs font-bold tracking-[0.2em] text-neutral-900 uppercase mb-4">
                  TÌM KIẾM
                </h4>

                {/* Ô input nền xám nhạt với icon kính lúp bên trong */}
                <form onSubmit={handleSearchSubmit} className="relative flex items-center bg-[#f5f5f5] px-3.5 py-2.5">
                  <input
                    type="text"
                    placeholder="Tìm kiếm sản phẩm..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                    className="w-full bg-transparent text-xs text-neutral-900 placeholder:text-neutral-400 outline-none pr-7 font-medium"
                  />
                  <button type="submit" className="absolute right-3 text-neutral-400 hover:text-black">
                    <SearchIcon className="w-4 h-4" />
                  </button>
                </form>

                {searchQuery && (
                  <div className="mt-2 text-right">
                    <button
                      onClick={() => setSearchQuery('')}
                      className="text-[11px] text-neutral-400 hover:text-black underline"
                    >
                      Xóa bộ lọc
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* 2. NÚT USER (CHỈ ICON NGƯỜI NHƯ HÌNH 2) */}
            <div className="relative">
              <button
                onClick={() => {
                  if (user) {
                    setUserDropdownOpen(!userDropdownOpen);
                  } else {
                    navigate('/login');
                  }
                }}
                className={`p-1.5 transition-colors focus:outline-none ${isHeaderActive ? 'text-black hover:text-neutral-600' : 'text-white hover:text-white/80'
                  }`}
                aria-label="Tài khoản"
              >
                <UserIcon className="w-5 h-5 sm:w-5.5 sm:h-5.5" />
              </button>

              {/* Menu tài khoản nhỏ khi user đã đăng nhập */}
              {user && userDropdownOpen && (
                <div className="absolute top-full right-0 mt-2 bg-white text-black shadow-xl border border-neutral-100 p-4 min-w-[240px] z-50 animate-slide-down">
                  <p className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-0.5">Xin chào,</p>
                  <p className="text-xs font-black text-black truncate mb-3">{user.fullName || user.email || 'Khách hàng'}</p>

                  <div className="space-y-1 mb-3 border-t border-neutral-100 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsMyOrdersOpen(true);
                        setUserDropdownOpen(false);
                      }}
                      className="w-full text-left py-2 px-2 text-[11px] font-bold uppercase tracking-wider text-neutral-800 hover:text-black hover:bg-neutral-50 transition-colors flex items-center gap-3 whitespace-nowrap rounded group"
                    >
                      <span className="w-8 h-8 rounded-lg bg-white border border-neutral-200 text-neutral-700 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:bg-neutral-200 group-hover:border-neutral-300 group-hover:text-black shadow-xs">
                        <OrderBoxIcon className="w-4 h-4" />
                      </span>
                      <span>Đơn hàng của tôi</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setIsMyReviewsOpen(true);
                        setUserDropdownOpen(false);
                      }}
                      className="w-full text-left py-2 px-2 text-[11px] font-bold uppercase tracking-wider text-neutral-800 hover:text-black hover:bg-neutral-50 transition-colors flex items-center gap-3 whitespace-nowrap rounded group"
                    >
                      <span className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200/60 text-amber-500 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:bg-amber-200 group-hover:border-amber-400 group-hover:text-amber-800 shadow-xs">
                        <ReviewStarIcon className="w-4 h-4" />
                      </span>
                      <span>Đánh giá của tôi</span>
                    </button>

                    <Link
                      to="/my-vouchers"
                      onClick={() => setUserDropdownOpen(false)}
                      className="w-full text-left py-2 px-2 text-[11px] font-bold uppercase tracking-wider text-neutral-800 hover:text-black hover:bg-neutral-50 transition-colors flex items-center gap-3 whitespace-nowrap rounded group"
                    >
                      <span className="w-8 h-8 rounded-lg bg-red-50 border border-red-200/60 text-red-500 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:bg-red-200 group-hover:border-red-400 group-hover:text-red-800 shadow-xs">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-5.25h5.25M7.5 15h3M3.375 5.25c-.621 0-1.125.504-1.125 1.125v3.026a2.999 2.999 0 010 5.198v3.026c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-3.026a2.999 2.999 0 010-5.198V6.375c0-.621-.504-1.125-1.125-1.125H3.375z" />
                        </svg>
                      </span>
                      <span>Kho voucher của tôi</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => {
                        setIsMyReturnsOpen(true);
                        setUserDropdownOpen(false);
                      }}
                      className="w-full text-left py-2 px-2 text-[11px] font-bold uppercase tracking-wider text-neutral-800 hover:text-black hover:bg-neutral-50 transition-colors flex items-center gap-3 whitespace-nowrap rounded group"
                    >
                      <span className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200/60 text-blue-600 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:bg-blue-200 group-hover:border-blue-400 group-hover:text-blue-800 shadow-xs">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                        </svg>
                      </span>
                      <span>Yêu cầu đổi / trả hàng</span>
                    </button>

                    {user.role === 'admin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          navigate('/admin');
                        }}
                        className="w-full text-left py-2 px-2 text-[11px] font-bold uppercase tracking-wider text-indigo-700 hover:text-indigo-900 hover:bg-indigo-50 transition-colors flex items-center gap-3 whitespace-nowrap rounded group"
                      >
                        <span className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200/60 text-indigo-600 flex items-center justify-center shrink-0 transition-all duration-200 group-hover:bg-indigo-100 group-hover:border-indigo-300 group-hover:text-indigo-800 shadow-xs">
                          <ShieldAdminIcon className="w-4 h-4" />
                        </span>
                        <span>Trang quản trị</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full py-2 text-center bg-black text-white text-[11px] font-bold uppercase tracking-wider hover:bg-neutral-800 transition-colors"
                  >
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>

            {/* 3. NÚT GIỎ HÀNG (CHỈ ICON XE ĐẨY VỚI CHẤM ĐỎ '0' NHƯ HÌNH 2) */}
            <button
              onClick={() => setIsCartOpen(true)}
              className={`relative p-1.5 transition-colors focus:outline-none ${isHeaderActive ? 'text-black hover:text-neutral-600' : 'text-white hover:text-white/80'
                }`}
              aria-label="Giỏ hàng"
            >
              <CartWireIcon className="w-5 h-5 sm:w-5.5 sm:h-5.5" />
              <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                {totalCartCount}
              </span>
            </button>

            {/* Mobile menu icon */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`md:hidden p-1 focus:outline-none ${isHeaderActive ? 'text-black' : 'text-white'}`}
              aria-label="Menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                {mobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile menu xổ xuống */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white text-black border-t border-neutral-100 px-6 py-5 space-y-3">
            {shopDropdownItems.map((item) => (
              <button
                key={item.label}
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(`/category/${encodeURIComponent(item.filter)}`);
                }}
                className={`block w-full text-left py-2 text-xs font-black tracking-widest uppercase flex items-center justify-between ${item.filter === 'NEW ARRIVALS' ? 'text-[#b91c1c]' : 'text-neutral-900'
                  }`}
              >
                <span>{item.label}</span>
                {item.filter === 'NEW ARRIVALS' && (
                  <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 bg-red-100 text-[#b91c1c] tracking-normal">
                    HOT
                  </span>
                )}
              </button>
            ))}

            {/* Mục Ưu đãi trên Mobile */}
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                navigate('/promotions');
              }}
              className="block w-full text-left py-2 text-xs font-black tracking-widest uppercase flex items-center justify-between text-red-600 hover:text-red-700 border-t border-neutral-100 pt-3"
            >
              <span>ƯU ĐÃI & VOUCHER</span>
              <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 bg-red-100 text-red-600 tracking-normal rounded-full animate-pulse">
                HOT
              </span>
            </button>

            {/* Mobile Account Section */}
            <div className="pt-3 border-t border-neutral-100">
              {user ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between py-1 text-xs font-bold text-neutral-600">
                    <span className="truncate max-w-[200px]">Xin chào, {user.fullName || user.email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setIsMyOrdersOpen(true);
                    }}
                    className="w-full text-left py-2 px-2.5 text-xs font-black uppercase tracking-[0.08em] text-neutral-900 hover:text-black flex items-center gap-2.5 rounded-lg hover:bg-neutral-50"
                  >
                    <span className="w-6 h-6 rounded-md bg-neutral-100 text-neutral-700 flex items-center justify-center shrink-0">
                      <OrderBoxIcon className="w-3.5 h-3.5" />
                    </span>
                    <span>Đơn hàng của tôi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setIsMyReviewsOpen(true);
                    }}
                    className="w-full text-left py-2 px-2.5 text-xs font-black uppercase tracking-[0.08em] text-neutral-900 hover:text-black flex items-center gap-2.5 rounded-lg hover:bg-neutral-50"
                  >
                    <span className="w-6 h-6 rounded-md bg-amber-50 text-amber-600 border border-amber-200/50 flex items-center justify-center shrink-0">
                      <ReviewStarIcon className="w-3.5 h-3.5" />
                    </span>
                    <span>Đánh giá của tôi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/my-vouchers');
                    }}
                    className="w-full text-left py-2 px-2.5 text-xs font-black uppercase tracking-[0.08em] text-neutral-900 hover:text-black flex items-center gap-2.5 rounded-lg hover:bg-neutral-50"
                  >
                    <span className="w-6 h-6 rounded-md bg-red-50 text-red-600 border border-red-200/50 flex items-center justify-center shrink-0">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 6v.75m0 3v.75m0 3v.75m0 3V18m-9-5.25h5.25M7.5 15h3M3.375 5.25c-.621 0-1.125.504-1.125 1.125v3.026a2.999 2.999 0 010 5.198v3.026c0 .621.504 1.125 1.125 1.125h17.25c.621 0 1.125-.504 1.125-1.125v-3.026a2.999 2.999 0 010-5.198V6.375c0-.621-.504-1.125-1.125-1.125H3.375z" />
                      </svg>
                    </span>
                    <span>Kho voucher của tôi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setIsMyReturnsOpen(true);
                    }}
                    className="w-full text-left py-2 px-2.5 text-xs font-black uppercase tracking-[0.08em] text-neutral-900 hover:text-black flex items-center gap-2.5 rounded-lg hover:bg-neutral-50"
                  >
                    <span className="w-6 h-6 rounded-md bg-blue-50 text-blue-600 border border-blue-200/50 flex items-center justify-center shrink-0">
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                      </svg>
                    </span>
                    <span>Yêu cầu đổi / trả hàng</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full text-center py-2 bg-black text-white text-xs font-bold uppercase tracking-wider mt-2"
                  >
                    Đăng xuất
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate('/login');
                  }}
                  className="w-full text-center py-2 bg-black text-white text-xs font-bold uppercase tracking-wider"
                >
                  Đăng nhập
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      {/* ========================================================= */}
      {/* HERO BANNER SECTION (CHỨA ẢNH slide.jpg) */}
      {/* ========================================================= */}
      <section id="hero-banner" className="relative w-full bg-black overflow-hidden">
        <div className="relative w-full h-[85vh] sm:h-[92vh] min-h-[580px]">
          <img
            src={slideImg}
            alt="M.B.B.C Streetwear Hero Lookbook"
            className="w-full h-full object-cover object-center block"
          />

          {/* Lớp gradient mỏng ở đỉnh để chữ trắng header luôn hiển thị rõ */}
          <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-black/45 via-black/10 to-transparent pointer-events-none" />
        </div>

        {/* Mũi tên chỉ xuống (chevron) ở giữa như hình Bacykism */}
        <div className="flex justify-center py-6 sm:py-8 bg-white">
          <button
            onClick={() => {
              document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="p-2 animate-bounce cursor-pointer focus:outline-none"
            aria-label="Cuộn xuống xem sản phẩm"
          >
            <BigChevronDownIcon />
          </button>
        </div>
      </section>

      {/* ========================================================= */}
      {/* PHÂN MỤC: NEW ARRIVALS & GRID THẺ SẢN PHẨM */}
      {/* ========================================================= */}
      <main id="products-section" className="w-full bg-white px-4 sm:px-8 lg:px-12 xl:px-16 pb-24">
        {/* TIÊU ĐỀ NEW ARRIVALS */}
        <div className="text-center mb-10 pt-2">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-[0.24em] text-black uppercase">
            HÀNG MỚI VỀ
          </h2>

          {/* Category Tabs tối giản */}
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-10 mt-6 border-b border-neutral-100 pb-4">
            {categoryTabs.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`text-[12px] sm:text-[13px] font-bold tracking-[0.14em] uppercase transition-colors relative pb-1 ${selectedCategory === cat
                  ? 'text-black font-black'
                  : 'text-neutral-400 hover:text-black'
                  }`}
              >
                {cat === 'ALL' ? 'TẤT CẢ' : cat}
                {selectedCategory === cat && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-black" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* GRID SẢN PHẨM CHUẨN FORM TỪ BACKEND DATABASE (5 CỘT DESKTOP NHƯ HÌNH 2) */}
        {isLoading ? (
          <div className="py-24 text-center text-neutral-400 text-xs font-semibold uppercase tracking-widest animate-pulse">
            Đang tải dữ liệu sản phẩm từ hệ thống...
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="text-center py-20 text-neutral-400 text-xs font-semibold uppercase tracking-widest">
            Không tìm thấy sản phẩm phù hợp.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-x-4 sm:gap-x-6 gap-y-10 sm:gap-y-12">
              {displayedProducts.map((product) => {
                const prodId = product._id || product.id;
                const prodImg = product.image || 'https://placehold.co/600x800/151515/ffffff?text=M.B.B.C';
                const hasVariants = product.variants && product.variants.length > 0;
                const variantSizes = hasVariants ? [...new Set(product.variants.map((v) => v.size))] : (product.sizes || []);
                const isOutOfStock = product.stock <= 0;
                const prodDiscount = getProductDiscount(product);

                return (
                  <div key={prodId} className="group flex flex-col text-left">
                    {/* Khung ảnh sạch tinh tế - bấm để xem chi tiết sản phẩm */}
                    <div
                      onClick={() => navigate(`/product/${prodId}`)}
                      className="relative aspect-[3/4] bg-[#f7f7f7] overflow-hidden cursor-pointer"
                    >
                      <img
                        src={prodImg}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                      {isOutOfStock ? (
                        <div className="absolute top-2 left-2 px-2 py-0.5 bg-black/80 text-white text-[10px] font-black uppercase tracking-wider">
                          HẾT HÀNG
                        </div>
                      ) : prodDiscount ? (
                        <div className="absolute top-2 left-2 px-2 py-0.5 bg-[#b91c1c] text-white text-[10px] font-black uppercase tracking-wider shadow-xs">
                          {prodDiscount.promo.discountType === 'percentage'
                            ? `-${prodDiscount.promo.discountValue}%`
                            : `-${prodDiscount.discountAmount.toLocaleString('vi-VN')}đ`}
                        </div>
                      ) : null}
                    </div>

                    {/* Dòng metadata kích thước / biến thể */}
                    <p className="text-[12px] text-neutral-400 font-normal mt-3 text-left">
                      {hasVariants ? `+${variantSizes.length} Kích thước (${product.variants.length} mẫu)` : (product.stock > 0 ? `Còn ${product.stock} ${product.unit || 'cái'}` : 'Hết hàng')}
                    </p>

                    {/* Tên sản phẩm - bấm để xem chi tiết */}
                    <h3
                      onClick={() => navigate(`/product/${prodId}`)}
                      className="text-[13px] font-semibold text-neutral-900 uppercase tracking-wide cursor-pointer hover:underline mt-1 line-clamp-1 text-left"
                    >
                      {product.name}
                    </h3>

                    {/* Hàng giá tiền & nút THÊM VÀO GIỎ */}
                    <div className="mt-2.5 flex items-center justify-between">
                      {prodDiscount ? (
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-[14px] font-bold text-[#b91c1c] tracking-tight">
                            {prodDiscount.finalPrice.toLocaleString('vi-VN')}<u>đ</u>
                          </span>
                          <span className="text-[11px] text-neutral-400 line-through">
                            {product.price ? product.price.toLocaleString('vi-VN') : 0}<u>đ</u>
                          </span>
                        </div>
                      ) : (
                        <span className="text-[14px] font-bold text-black tracking-tight">
                          {product.price ? product.price.toLocaleString('vi-VN') : 0}<u>đ</u>
                        </span>
                      )}

                      <button
                        onClick={() => openQuickView(product)}
                        disabled={isOutOfStock}
                        className="flex items-center gap-1.5 group/btn text-black hover:opacity-75 transition-opacity focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        <span className="text-[11px] font-bold tracking-wider uppercase">
                          {isOutOfStock ? 'HẾT HÀNG' : 'CHỌN SIZE'}
                        </span>
                        <div className="w-7 h-7 bg-[#111111] hover:bg-black rounded-full flex items-center justify-center text-white shrink-0 group-hover/btn:scale-105 transition-transform active:scale-95 shadow-sm">
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                          </svg>
                        </div>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* NÚT XEM THÊM SẢN PHẨM CHUẨN MẪU HÌNH 2 & 3 */}
            {visibleLimit < filteredProducts.length && (
              <div className="mt-12 sm:mt-16 text-center">
                <button
                  onClick={() => setVisibleLimit((prev) => prev + 10)}
                  className="group inline-flex items-center justify-center gap-2.5 px-8 sm:px-12 py-3 border border-black bg-white text-black text-xs sm:text-[13px] font-medium tracking-wide hover:bg-[#222222] hover:text-white transition-all duration-300 ease-out focus:outline-none shadow-xs active:scale-[0.98]"
                >
                  <span>Xem thêm sản phẩm</span>
                  <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
                </button>
              </div>
            )}
          </>
        )}
      </main>

      {/* ========================================================= */}
      {/* ABOUT US SECTION (3 TAB CHUYÊN BIỆT: CÂU CHUYỆN - TRIẾT LÝ - CỬA HÀNG) */}
      {/* ========================================================= */}
      <section id="about-section" className="w-full border-t border-neutral-100 py-16 sm:py-20 px-6 sm:px-12 bg-white">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10">
            <span className="text-[10px] font-black tracking-[0.26em] text-[#b91c1c] uppercase block mb-2">
              M.B.B.C STUDIO &amp; STREETWEAR
            </span>
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-[0.2em] text-black uppercase mb-3">
              VỀ M.B.B.C
            </h3>
            <p className="text-xs sm:text-sm text-neutral-500 max-w-2xl mx-auto leading-relaxed">
              Thương hiệu thời trang đường phố đương đại chú trọng cấu trúc phom dáng, chất liệu bền bỉ và trải nghiệm mua sắm minh bạch.
            </p>
          </div>

          {/* Thanh chuyển đổi 3 nội dung tương ứng 3 mục con trên Header */}
          <div className="flex flex-wrap justify-center border-b border-neutral-200 mb-10 gap-2 sm:gap-8">
            {[
              { key: 'story', label: 'CÂU CHUYỆN THƯƠNG HIỆU' },
              { key: 'philosophy', label: 'TRIẾT LÝ PHONG CÁCH' },
              { key: 'stores', label: 'HỆ THỐNG CỬA HÀNG' },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveAboutTab(tab.key)}
                className={`pb-3.5 px-2 text-[11px] sm:text-xs font-black tracking-[0.16em] uppercase border-b-2 transition-all cursor-pointer ${activeAboutTab === tab.key
                  ? 'border-black text-black'
                  : 'border-transparent text-neutral-400 hover:text-neutral-700'
                  }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* TAB 1: CÂU CHUYỆN THƯƠNG HIỆU */}
          {activeAboutTab === 'story' && (
            <div id="about-story" className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start text-left animate-fade-in">
              <div className="md:col-span-5 bg-black text-white p-8 rounded-xs">
                <span className="text-[10px] font-black tracking-[0.22em] text-[#b91c1c] uppercase block mb-2">
                  CÂU CHUYỆN THƯƠNG HIỆU
                </span>
                <h4 className="text-xl font-black uppercase tracking-wide leading-snug mb-4">
                  KHỞI NGUỒN TỪ NHỊP SỐNG ĐƯỜNG PHỐ SÀI GÒN
                </h4>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  M.B.B.C được hình thành từ mong muốn tạo nên những sản phẩm streetwear vừa mang cá tính thị giác mạnh mẽ, vừa đủ thoải mái để đồng hành cùng bạn trong nhịp sống năng động hằng ngày.
                </p>
              </div>

              <div className="md:col-span-7 space-y-4 text-xs sm:text-sm text-neutral-600 leading-relaxed">
                <p>
                  Bắt đầu từ những thiết kế áo thun Graphic và Boxy Oversize đầu tiên tại <strong className="text-black">TP. Hồ Chí Minh</strong>, M.B.B.C không chạy theo số lượng ồ ạt mà tập trung hoàn thiện từng chi tiết: từ định lượng vải Heavyweight Cotton, độ đứng vai của phom áo cho đến kỹ thuật in ấn sắc nét, ít bong tróc theo thời gian.
                </p>
                <p>
                  Mỗi dòng sản phẩm — từ <strong className="text-black">Áo thun (Tee)</strong>, <strong className="text-black">Áo khoác Denim (Jacket)</strong> cho đến phụ kiện nón, thắt lưng — đều được gia công trực tiếp cùng các xưởng may đối tác uy tín trong nước và kiểm duyệt chất lượng nghiêm ngặt tại kho trước khi xuất bán.
                </p>
                <p>
                  Trên nền tảng trực tuyến của M.B.B.C, mọi thông số tồn kho theo từng Size, từng Màu sắc và hình ảnh thực tế đều được cập nhật minh bạch theo thời gian thực để khách hàng yên tâm lựa chọn đúng sản phẩm ưng ý.
                </p>
              </div>
            </div>
          )}

          {/* TAB 2: TRIẾT LÝ PHONG CÁCH */}
          {activeAboutTab === 'philosophy' && (
            <div id="about-philosophy" className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left animate-fade-in">
              <div className="p-6 bg-[#fafafa] border border-neutral-200 rounded-xs space-y-3">
                <span className="text-[11px] font-black tracking-[0.2em] text-[#b91c1c] uppercase block">
                  01 / PHOM DÁNG
                </span>
                <h4 className="text-base font-black uppercase tracking-wide text-black">
                  BOXY OVERSIZE ĐẶC TRƯNG
                </h4>
                <p className="text-xs sm:text-[13px] text-neutral-600 leading-relaxed">
                  Thiết kế phần vai hơi trễ cùng chiều dài thân áo cân đối giúp che khuyết điểm tốt, tạo cảm giác phóng khoáng nhưng vẫn giữ được nét gọn gàng, chỉn chu cho cả nam và nữ.
                </p>
              </div>

              <div className="p-6 bg-[#fafafa] border border-neutral-200 rounded-xs space-y-3">
                <span className="text-[11px] font-black tracking-[0.2em] text-[#b91c1c] uppercase block">
                  02 / CHẤT LIỆU
                </span>
                <h4 className="text-base font-black uppercase tracking-wide text-black">
                  HEAVYWEIGHT COTTON &amp; DENIM
                </h4>
                <p className="text-xs sm:text-[13px] text-neutral-600 leading-relaxed">
                  Ưu tiên sử dụng chất liệu Cotton định lượng cao thoáng khí và Denim dày dặn, giúp trang phục giữ vững cấu trúc phom ban đầu, hạn chế nhăn nhàu và bai dão sau nhiều lần giặt.
                </p>
              </div>

              <div className="p-6 bg-[#fafafa] border border-neutral-200 rounded-xs space-y-3">
                <span className="text-[11px] font-black tracking-[0.2em] text-[#b91c1c] uppercase block">
                  03 / ỨNG DỤNG
                </span>
                <h4 className="text-base font-black uppercase tracking-wide text-black">
                  TỐI GIẢN &amp; DỄ PHỐI ĐỒ
                </h4>
                <p className="text-xs sm:text-[13px] text-neutral-600 leading-relaxed">
                  Bảng màu trung tính (Đen, Trắng, Xám, Xanh Wash) kết hợp các điểm nhấn đồ họa đặc trưng giúp bạn dễ dàng phối lớp (layering) cùng quần jean, nón trucker hay phụ kiện mỗi ngày.
                </p>
              </div>
            </div>
          )}

          {/* TAB 3: HỆ THỐNG CỬA HÀNG & LIÊN HỆ */}
          {activeAboutTab === 'stores' && (
            <div id="about-stores" className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left animate-fade-in">
              <div className="p-6 bg-[#fafafa] border border-neutral-200 rounded-xs space-y-2.5">
                <span className="text-[10px] font-black tracking-[0.2em] text-[#b91c1c] uppercase block">
                  TP. HỒ CHÍ MINH
                </span>
                <h4 className="text-sm font-black uppercase tracking-wider text-black">
                  KHO TRUNG TÂM &amp; STUDIO M.B.B.C
                </h4>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Khu vực Quận 4, TP. Hồ Chí Minh nơi lưu trữ hàng hóa, đóng gói đơn hàng và tiếp nhận kiểm tra các yêu cầu đổi/trả sản phẩm trên toàn quốc.
                </p>
              </div>

              <div className="p-6 bg-[#fafafa] border border-neutral-200 rounded-xs space-y-2.5">
                <span className="text-[10px] font-black tracking-[0.2em] text-[#b91c1c] uppercase block">
                  MUA SẮM TRỰC TUYẾN
                </span>
                <h4 className="text-sm font-black uppercase tracking-wider text-black">
                  WEBSITE CHÍNH THỨC 24/7
                </h4>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Đặt hàng trực tuyến nhanh chóng, tự động áp dụng voucher ưu đãi và theo dõi từng bước xử lý đơn hàng ngay trong mục tài khoản cá nhân.
                </p>
              </div>

              <div className="p-6 bg-[#fafafa] border border-neutral-200 rounded-xs space-y-2.5">
                <span className="text-[10px] font-black tracking-[0.2em] text-[#b91c1c] uppercase block">
                  HỖ TRỢ KHÁCH HÀNG
                </span>
                <h4 className="text-sm font-black uppercase tracking-wider text-black">
                  KÊNH LIÊN HỆ TRỰC TIẾP
                </h4>
                <div className="text-xs text-neutral-600 space-y-1">
                  <p><strong className="text-black">Hotline:</strong>  039 778 9902</p>
                  <p><strong className="text-black">Email:</strong> baohainao2016@gmail.com</p>
                  <p><strong className="text-black">Thời gian:</strong> 09:00 – 21:00 (Thứ 2 – Chủ nhật)</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ========================================================= */}
      {/* DOMESTIC SHIPPING & POLICY SECTION */}
      {/* ========================================================= */}
      <section id="shipping-section" className="w-full border-t border-neutral-100 py-12 px-6 sm:px-12 bg-[#fafafa]">
        <div className="max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
          <div>
            <h4 className="text-xs font-black tracking-widest text-black uppercase mb-1.5">GIAO HÀNG TOÀN QUỐC (GHN)</h4>
            <p className="text-xs text-neutral-500 font-medium leading-relaxed">
              Kết nối trực tiếp Giao Hàng Nhanh (GHN), tính phí vận chuyển minh bạch theo từng Quận/Huyện &amp; Phường/Xã
            </p>
          </div>
          <div>
            <h4 className="text-xs font-black tracking-widest text-black uppercase mb-1.5">TRẢ HÀNG &amp; HOÀN TIỀN 7 NGÀY</h4>
            <p className="text-xs text-neutral-500 font-medium leading-relaxed">
              Gửi yêu cầu trả hàng/hoàn tiền trong vòng 7 ngày kể từ khi giao thành công (muốn đổi size/màu vui lòng trả hàng &amp; đặt đơn mới)
            </p>
          </div>
          <div>
            <h4 className="text-xs font-black tracking-widest text-black uppercase mb-1.5">COD &amp; HÓA ĐƠN ĐIỆN TỬ</h4>
            <p className="text-xs text-neutral-500 font-medium leading-relaxed">
              Hỗ trợ thanh toán COD khi nhận hàng hoặc chuyển khoản, kèm email xác nhận đơn hàng &amp; hóa đơn PDF
            </p>
          </div>
        </div>
      </section>

      {/* ========================================================= */}
      {/* FOOTER STREETWEAR (NỀN ĐEN CHỮ ĐỎ M.B.B.C. CHUẨN MẪU) */}
      {/* ========================================================= */}
      <footer className="w-full bg-black text-white pt-12 sm:pt-16 pb-8 px-6 sm:px-12 border-t border-neutral-900 select-none overflow-hidden">
        <div className="w-full flex flex-col justify-between">
          {/* CHỮ M.B.B.C. TO KHỔNG LỒ MÀU ĐỎ NẰM TRÊN NỀN ĐEN */}
          <div className="w-full overflow-hidden mb-8 sm:mb-12">
            <h2 className="font-condensed text-[#b91c1c] text-[20vw] sm:text-[18vw] lg:text-[17.5vw] font-black leading-[0.82] tracking-[-0.02em] whitespace-nowrap select-none hover:text-[#d62020] transition-colors duration-300">
              M.B.B.C.
            </h2>
          </div>

          {/* DÒNG THÔNG TIN CUỐI TRANG */}
          <div className="w-full border-t border-neutral-900 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-neutral-400 gap-4">
            <div className="flex items-center gap-2 text-[11px] tracking-wider text-neutral-400">
              <span>© 2026 M.B.B.C.</span>
              <span className="text-neutral-700">•</span>
              <span className="uppercase text-neutral-400">All rights reserved.</span>
            </div>

            <div className="flex items-center gap-6 text-neutral-400 font-bold uppercase text-[11px] tracking-wider">
              <button type="button" onClick={() => setActiveFooterModal('returnPolicy')} className="hover:text-white transition-colors cursor-pointer">
                Chính sách trả hàng
              </button>
              <button type="button" onClick={() => setActiveFooterModal('size')} className="hover:text-white transition-colors cursor-pointer">
                Hướng dẫn size
              </button>
              <button type="button" onClick={() => setActiveFooterModal('contact')} className="hover:text-white transition-colors cursor-pointer">
                Liên hệ
              </button>
            </div>
          </div>
        </div>
      </footer>


      {/* ========================================================= */}
      {/* QUICK VIEW MODAL (CHỌN SIZE & MÀU SẮC) */}
      {/* ========================================================= */}
      {quickViewProduct && (() => {
        const qvHasVariants = Boolean(quickViewProduct.variants && quickViewProduct.variants.length > 0);
        const qvSizes = qvHasVariants
          ? [...new Set(quickViewProduct.variants.map((v) => v.size))]
          : (quickViewProduct.sizes && quickViewProduct.sizes.length > 0 ? quickViewProduct.sizes : ['S', 'M', 'L', 'XL']);
        const qvColors = qvHasVariants
          ? [...new Set(quickViewProduct.variants.map((v) => v.color))]
          : [];

        // Tìm biến thể khớp với size và màu hiện chọn
        const currentVariant = qvHasVariants
          ? quickViewProduct.variants.find((v) => v.size === quickViewSize && v.color === quickViewColor)
          : null;

        const currentStock = qvHasVariants
          ? (currentVariant?.stock || 0)
          : (quickViewProduct.stock || 0);

        const isOutOfStock = qvHasVariants
          ? (!currentVariant || currentStock <= 0)
          : (currentStock <= 0);
        const qvDiscount = getProductDiscount(quickViewProduct);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setQuickViewProduct(null)} />
            <div className="relative bg-white text-black max-w-2xl w-full p-6 sm:p-8 z-10 shadow-2xl max-h-[90vh] overflow-y-auto">
              <button onClick={() => setQuickViewProduct(null)} className="absolute top-4 right-4 p-2 text-neutral-500 hover:text-black">
                <CloseIcon />
              </button>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="aspect-[3/4] bg-neutral-100 overflow-hidden relative">
                  <img src={quickViewProduct.image} alt={quickViewProduct.name} className="w-full h-full object-cover" />
                  {isOutOfStock ? (
                    <div className="absolute top-3 left-3 px-2.5 py-1 bg-black/85 text-white text-[11px] font-black uppercase tracking-wider">
                      HẾT HÀNG
                    </div>
                  ) : qvDiscount ? (
                    <div className="absolute top-3 left-3 px-2.5 py-1 bg-[#b91c1c] text-white text-[11px] font-black uppercase tracking-wider shadow-xs">
                      {qvDiscount.promo.discountType === 'percentage'
                        ? `-${qvDiscount.promo.discountValue}%`
                        : `-${qvDiscount.discountAmount.toLocaleString('vi-VN')}đ`}
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-col justify-between">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-sm font-extrabold text-black uppercase leading-tight tracking-wider">{quickViewProduct.name}</h3>
                      {qvDiscount ? (
                        <div className="flex items-baseline gap-2 mt-2">
                          <span className="text-base font-black text-[#b91c1c]">{formatPrice(qvDiscount.finalPrice)}</span>
                          <span className="text-xs text-neutral-400 line-through">{formatPrice(quickViewProduct.price)}</span>
                        </div>
                      ) : (
                        <p className="text-base font-black text-neutral-900 mt-2">{formatPrice(quickViewProduct.price)}</p>
                      )}
                      {quickViewProduct.description && (
                        <p className="text-xs text-neutral-500 mt-2.5 leading-relaxed font-medium line-clamp-3">{quickViewProduct.description}</p>
                      )}
                    </div>

                    {/* CHỌN SIZE */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-bold uppercase tracking-wider">KÍCH THƯỚC (SIZE):</span>
                        <span className="text-xs font-bold text-black">{quickViewSize}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {qvSizes.map((sz) => {
                          const sizeStock = qvHasVariants
                            ? quickViewProduct.variants.filter((v) => v.size === sz).reduce((s, v) => s + v.stock, 0)
                            : quickViewProduct.stock;
                          const isSizeEmpty = sizeStock <= 0;

                          return (
                            <button
                              key={sz}
                              onClick={() => {
                                setQuickViewSize(sz);
                                if (qvHasVariants) {
                                  // Tự chọn màu đầu tiên còn hàng của size này nếu có
                                  const matchingInStock = quickViewProduct.variants.find((v) => v.size === sz && v.stock > 0);
                                  if (matchingInStock) {
                                    setQuickViewColor(matchingInStock.color);
                                  }
                                }
                              }}
                              className={`px-3.5 py-2 text-xs font-extrabold border transition-all ${quickViewSize === sz
                                ? 'bg-black text-white border-black shadow-xs'
                                : isSizeEmpty
                                  ? 'border-neutral-200 text-neutral-300 bg-neutral-50 line-through'
                                  : 'border-neutral-300 text-black hover:border-black'
                                }`}
                            >
                              {sz}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* CHỌN MÀU SẮC (NẾU CÓ BIẾN THỂ) */}
                    {qvColors.length > 0 && (
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-bold uppercase tracking-wider">MÀU SẮC:</span>
                          <span className="text-xs font-bold text-black">{quickViewColor}</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {qvColors.map((cl) => {
                            const variantForColor = quickViewProduct.variants.find(
                              (v) => v.size === quickViewSize && v.color === cl
                            );
                            const isColorEmpty = !variantForColor || variantForColor.stock <= 0;

                            return (
                              <button
                                key={cl}
                                onClick={() => setQuickViewColor(cl)}
                                className={`px-3 py-1.5 text-xs font-bold border transition-all ${quickViewColor === cl
                                  ? 'bg-black text-white border-black shadow-xs'
                                  : isColorEmpty
                                    ? 'border-neutral-200 text-neutral-300 bg-neutral-50 line-through'
                                    : 'border-neutral-300 text-black hover:border-black'
                                  }`}
                              >
                                {cl}
                                {isColorEmpty && <span className="text-[10px] ml-1 text-red-500 font-normal">(Hết)</span>}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* THÔNG BÁO TÌNH TRẠNG TỒN KHO */}
                    <div className="pt-2">
                      {isOutOfStock ? (
                        <div className="p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded text-center">
                          Mẫu ({quickViewSize}{quickViewColor ? ` - ${quickViewColor}` : ''}) hiện đã HẾT HÀNG
                        </div>
                      ) : (
                        <div className="text-xs text-neutral-500 font-medium">
                          Tồn kho khả dụng: <strong className="text-black">{currentStock}</strong> {quickViewProduct.unit || 'cái'}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="pt-6 space-y-2">
                    <button
                      onClick={() => {
                        addToCart(quickViewProduct, quickViewSize, quickViewColor, 1);
                        setQuickViewProduct(null);
                      }}
                      disabled={isOutOfStock}
                      className="w-full py-3.5 bg-black text-white text-xs font-black tracking-widest uppercase hover:bg-neutral-800 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                    >
                      {isOutOfStock ? 'HẾT HÀNG' : 'THÊM VÀO GIỎ HÀNG'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const targetId = quickViewProduct._id || quickViewProduct.id;
                        setQuickViewProduct(null);
                        navigate(`/product/${targetId}`);
                      }}
                      className="w-full py-2.5 border border-neutral-300 text-black text-xs font-bold uppercase tracking-wider hover:bg-neutral-100 transition-colors text-center"
                    >
                      XEM TRANG CHI TIẾT SẢN PHẨM →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================================= */}
      {/* MODAL GIỎ HÀNG, THANH TOÁN & ĐƠN HÀNG DÙNG CHUNG */}
      {/* ========================================================= */}
      <StoreModals onOrderCompleted={fetchBackendProducts} />
    </div>
  );
};

export default CustomerHome;
