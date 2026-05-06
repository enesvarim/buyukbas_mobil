export default function Index() {
  // Yönlendirme işlemi (Redirect) tamamen app/_layout.tsx içerisindeki 
  // RouteGuard (useEffect -> router.replace) tarafından güvenli bir şekilde 
  // yönetildiği için burada boş bir element dönüyoruz.
  // Burada <Redirect /> kullanmak Web'de pushState null hatasına yol açar.
  return null;
}
