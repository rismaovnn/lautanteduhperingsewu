# Unduh foto produk Yamaha ke assets\img\products (versi anti-macet)
# Jalankan dari folder utama website:  npm run foto
$ErrorActionPreference = "Continue"
$ProgressPreference = "SilentlyContinue"   # progress bar bikin Invoke-WebRequest sangat lambat di PowerShell 5
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12

$dir = "assets\img\products"
New-Item -ItemType Directory -Force -Path $dir | Out-Null

$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
$headers = @{ "Accept" = "image/png,image/*,*/*" }

$items = @(
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778057650.png"; File = "nmax-neo-version.png"; Name = "NMAX NEO VERSION" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778647780.png"; File = "nmax-neo-spc-livery.png"; Name = "NMAX NEO SPC LIVERY" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778057562.png"; File = "nmax-neo-s-version.png"; Name = "NMAX NEO S VERSION" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778659409.png"; File = "nmax-neo-s-spc-livery.png"; Name = "NMAX NEO S SPC LIVERY" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778057751.png"; File = "nmax-turbo.png"; Name = "NMAX TURBO" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778057875.png"; File = "nmax-turbo-tech-max.png"; Name = "NMAX TURBO TECH MAX" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778659480.png"; File = "nmax-turbo-tech-max-spc-livery.png"; Name = "NMAX TURBO TECH MAX SPC LIVERY" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778120804.png"; File = "nmax-turbo-tech-max-ultimate.png"; Name = "NMAX TURBO TECH MAX ULTIMATE" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778659571.png"; File = "xmax-spc-livery.png"; Name = "XMAX SPC LIVERY" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778061108.png"; File = "xmax-250-connected.png"; Name = "XMAX 250 CONNECTED" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1775917730.png"; File = "xmax-250-tech-max.png"; Name = "XMAX 250 TECH MAX" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1781231153.png"; File = "all-new-aerox-155.png"; Name = "ALL NEW AEROX 155" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1781231203.png"; File = "all-new-aerox-155-cybercity.png"; Name = "ALL NEW AEROX 155 CYBERCITY" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778060053.png"; File = "aerox-alpha.png"; Name = "AEROX ALPHA" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778060122.png"; File = "aerox-alpha-cybercity-non-abs.png"; Name = "AEROX ALPHA CYBERCITY NON ABS" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778060197.png"; File = "aerox-alpha-cybercity-abs.png"; Name = "AEROX ALPHA CYBERCITY ABS" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778060275.png"; File = "aerox-alpha-turbo.png"; Name = "AEROX ALPHA TURBO" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778647652.png"; File = "aerox-alpha-turbo-70th-livery.png"; Name = "AEROX ALPHA TURBO 70TH LIVERY" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778060348.png"; File = "aerox-alpha-turbo-ultimate.png"; Name = "AEROX ALPHA TURBO ULTIMATE" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778058203.png"; File = "lexi-lx-155-connected.png"; Name = "LEXI LX 155 CONNECTED" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778058108.png"; File = "lexi-lx-155-s-connected.png"; Name = "LEXI LX 155 S CONNECTED" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778058263.png"; File = "lexi-lx-155-connected-abs.png"; Name = "LEXI LX 155 CONNECTED ABS" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1791424245.png"; File = "grand-filano-hybrid-neo.png"; Name = "GRAND FILANO HYBRID NEO" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778058368.png"; File = "grand-filano-hybrid-lux.png"; Name = "GRAND FILANO HYBRID LUX" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1781230977.png"; File = "fazzio-hybrid.png"; Name = "FAZZIO HYBRID" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1789704981.png"; File = "fazzio-sunset-blue.png"; Name = "FAZZIO SUNSET BLUE" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778059634.png"; File = "fazzio-hybrid-neo.png"; Name = "FAZZIO HYBRID NEO" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778059930.png"; File = "fazzio-hybrid-lux.png"; Name = "FAZZIO HYBRID LUX" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778645150.png"; File = "fazzio-starry-night.png"; Name = "FAZZIO STARRY NIGHT" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778055652.png"; File = "g-ultima-hybrid.png"; Name = "G ULTIMA HYBRID" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1781230739.png"; File = "g-ultima-hybrid-solid.png"; Name = "G ULTIMA HYBRID SOLID" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1781230698.png"; File = "g-ultima-hybrid-s.png"; Name = "G ULTIMA HYBRID S" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1781230778.png"; File = "g-ultima-hybrid-smart.png"; Name = "G ULTIMA HYBRID SMART" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778121457.png"; File = "gear-125.png"; Name = "GEAR 125" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778060533.png"; File = "freego-125.png"; Name = "FREEGO 125" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778060466.png"; File = "freego-125-c.png"; Name = "FREEGO 125 C" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778060748.png"; File = "all-new-xride-125.png"; Name = "ALL NEW XRIDE 125" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778062800.png"; File = "mio-m3-sp.png"; Name = "MIO M3 SP" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778063082.png"; File = "mio-m3-cw.png"; Name = "MIO M3 CW" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1775918945.png"; File = "all-new-xsr-155.png"; Name = "ALL NEW XSR 155" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778659649.png"; File = "xsr-155-70th-livery.png"; Name = "XSR 155 70TH LIVERY" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778061675.png"; File = "all-new-r15-c.png"; Name = "ALL NEW R15 C" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778061792.png"; File = "all-new-r15-c-abs.png"; Name = "ALL NEW R15 C-ABS" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778659729.png"; File = "r15m-c-abs-70th-livery.png"; Name = "R15M C-ABS 70TH LIVERY" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778062525.png"; File = "r-25-abs.png"; Name = "R 25 ABS" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778062177.png"; File = "mt-25-abs.png"; Name = "MT 25 ABS" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778062090.png"; File = "mt-15.png"; Name = "MT 15" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778062324.png"; File = "all-new-vixion.png"; Name = "ALL NEW VIXION" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778062387.png"; File = "all-new-vixion-r.png"; Name = "ALL NEW VIXION R" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1775919044.png"; File = "wr-155-r.png"; Name = "WR 155 R" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778121303.png"; File = "mx-king-150-cybercity.png"; Name = "MX KING 150 CYBERCITY" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778061410.png"; File = "mx-king-150.png"; Name = "MX KING 150" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778647564.png"; File = "mx-king-70th-livery.png"; Name = "MX KING 70TH LIVERY" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1781777424.png"; File = "mx-king-150-prima-pramac.png"; Name = "MX KING 150 PRIMA PRAMAC" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778121197.png"; File = "jupiter-z-cw-fi.png"; Name = "JUPITER Z CW Fi" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778121090.png"; File = "vega-force-sw.png"; Name = "VEGA FORCE SW" },
    @{ Url = "https://www.yamaha-lampung.com/images/produk_1778062894.png"; File = "vega-force-cw.png"; Name = "VEGA FORCE CW" }
)

$ok = 0; $gagal = @()
$i = 0
foreach ($it in $items) {
    $i++
    $out = Join-Path $dir $it.File
    if ((Test-Path $out) -and ((Get-Item $out).Length -gt 1000)) {
        Write-Host ("[{0}/{1}] SUDAH ADA  {2}" -f $i, $items.Count, $it.Name)
        $ok++; continue
    }
    Write-Host ("[{0}/{1}] Mengunduh  {2} ..." -f $i, $items.Count, $it.Name) -NoNewline
    try {
        $h = @{ "Accept" = $headers["Accept"]; "Referer" = ("https://" + ([uri]$it.Url).Host + "/") }
        Invoke-WebRequest -Uri $it.Url -OutFile $out -UserAgent $ua -Headers $h -TimeoutSec 30 -UseBasicParsing
        Write-Host "  OK"
        $ok++
    } catch {
        Write-Host "  GAGAL" -ForegroundColor Red
        Write-Host ("    " + $_.Exception.Message) -ForegroundColor DarkYellow
        $gagal += $it.Name
        if (Test-Path $out) { Remove-Item $out -Force }
    }
}

Write-Host ""
Write-Host ("Selesai: {0} berhasil, {1} gagal." -f $ok, $gagal.Count)
if ($gagal.Count -gt 0) { Write-Host ("Gagal: " + ($gagal -join ", ")) -ForegroundColor Red }

if ($ok -gt 0) {
    (Get-Content "assets\js\data.js") -replace 'useLocalImages:\s*false','useLocalImages: true' | Set-Content "assets\js\data.js"
    Write-Host "useLocalImages sudah diubah ke true. Refresh halaman di browser."
}
