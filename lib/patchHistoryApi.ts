/**
 * Expo Router Web Patch
 * 
 * expo-router'ın createMemoryHistory.js dosyası, History.pushState ve
 * History.replaceState çağrılarından sonra bir DOM elementine dispatchEvent
 * yapmaya çalışır. Chrome'da mobil emülatör açıldığında veya sayfa yeniden
 * boyutlandırıldığında bu element null olabilir ve "Cannot read properties
 * of null (reading 'dispatchEvent')" hatası fırlar.
 *
 * Bu dosya, History API'yi güvenli bir şekilde sarar (monkey-patch) ve
 * expo-router'ın bu bilinen hatasını sessizce yakalar.
 *
 * ÖNEMLİ: Bu dosya _layout.tsx'in en üstünde, diğer tüm importlardan
 * ÖNCE import edilmelidir.
 */

if (typeof window !== 'undefined' && typeof History !== 'undefined') {
  const _pushState = History.prototype.pushState;
  const _replaceState = History.prototype.replaceState;

  History.prototype.pushState = function (...args: any[]) {
    try {
      return _pushState.apply(this, args);
    } catch (e: any) {
      if (e?.message?.includes('dispatchEvent')) {
        // Expo Router'ın bilinen web hatası — sessizce yoksay
        console.debug('[patchHistoryApi] pushState dispatchEvent hatası yakalandı ve yoksayıldı');
        return;
      }
      throw e; // Başka hataları yeniden fırlat
    }
  };

  History.prototype.replaceState = function (...args: any[]) {
    try {
      return _replaceState.apply(this, args);
    } catch (e: any) {
      if (e?.message?.includes('dispatchEvent')) {
        console.debug('[patchHistoryApi] replaceState dispatchEvent hatası yakalandı ve yoksayıldı');
        return;
      }
      throw e;
    }
  };
}

export {}; // TypeScript modül olarak algılasın
