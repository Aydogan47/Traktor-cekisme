// Çevrimiçi rekor tablosu ve hayalet yarışı için yer tutucu.
// Şimdilik her şey telefonda (localStorage) duruyor. İkinci aşamada burası
// Firebase (Firestore) ile doldurulacak:
//   submitRun({ name, load, dist, ghost })  -> skoru ve kayıtlı çekişi yükler
//   topScores(load)                         -> en iyi 10 skoru getirir
//   fetchGhost(load, rank)                  -> başka bir oyuncunun çekişini getirir
// Oyun bu üç fonksiyonu çağırıyor; Firebase eklenince oyun kodu değişmeyecek.
(function (root) {
  const Online = {
    enabled: false,
    async submitRun(_run) { return false; },
    async topScores(_load) { return []; },
    async fetchGhost(_load, _rank) { return null; },
  };
  root.Online = Online;
})(this);
