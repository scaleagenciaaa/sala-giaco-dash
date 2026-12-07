# Gera data-cafe.js (window.SALA_CAFE) com o funil CAFE (captacao de leads), puxado do Meta via MCP.
# Conta CA 01 - Giacobelli (874011009275887). 2 campanhas:
#   52610685191785 = "Teste inicial"   -> leads no SITE (pixel Lead), tem LPV  -> conversao = leads / LPV
#   52611661212385 = "Teste lead ads"  -> formulario NATIVO (Lead Ad)          -> conversao = leads / cliques
# Insumo: data/cafe-ads-daily.json = [date, campaignId, adset, ad, spend, impr, reach, clicks, lpv, leads] (anuncio x dia, gasto cru)
# Imposto Meta x1,1385 no gasto. ALCANCE e metrica unica: total por campanha vem do insight maximum (constantes abaixo).
# O cron NAO toca neste arquivo: refresh = re-puxar o MCP (anuncio x dia desde 21/11), reescrever o json, rodar este build.
$ErrorActionPreference='Stop'
$TAX=1.1385
$root='C:\dev\sala-giaco'

# ATUALIZAR a cada refresh (consulta campanha date_preset=maximum, campo reach):
$REACH = @{ '52610685191785'=8921; '52611661212385'=1825 }

$CAMPS = @(
  [pscustomobject]@{ id='52610685191785'; key='lp';   short='Teste inicial (site)';   kind='lp';   name='CAFE | E2-CAP | P2-FRIO | LEAD | ABO | 2026-11-21 | Teste inicial' },
  [pscustomobject]@{ id='52611661212385'; key='form'; short='Teste lead ads (form)'; kind='form'; name='CAFE | E2-CAP | P2-FRIO | LEAD | ABO | 2026-11-25 | Teste lead ads' }
)
$byId=@{}; foreach($c in $CAMPS){ $byId[$c.id]=$c }

$raw = Get-Content "$root\data\cafe-ads-daily.json" -Raw -Encoding UTF8 | ConvertFrom-Json
$grain=@()
foreach($r in $raw){
  $c=$byId[[string]$r[1]]; if(-not $c){ throw "campanha desconhecida: $($r[1])" }
  $grain += [pscustomobject]@{ date=[string]$r[0]; camp=$c.key; campaign=$c.name; adset=[string]$r[2]; ad=[string]$r[3];
    spend=[math]::Round([double]$r[4]*$TAX,2); impr=[int]$r[5]; reach=[int]$r[6]; clicks=[int]$r[7]; lpv=[int]$r[8]; leads=[int]$r[9] }
}
$dates=@($grain | ForEach-Object { $_.date } | Sort-Object -Unique)
$campOut=@()
foreach($c in $CAMPS){
  $rows=@($grain | Where-Object { $_.camp -eq $c.key })
  $s=0.0;$i=0;$k=0;$l=0;$d=0; foreach($x in $rows){ $s+=$x.spend;$i+=$x.impr;$k+=$x.clicks;$l+=$x.lpv;$d+=$x.leads }
  $campOut += [pscustomobject]@{ key=$c.key; id=$c.id; name=$c.name; short=$c.short; kind=$c.kind;
    totals=[pscustomobject]@{ spend=[math]::Round($s,2); impr=$i; reach=$REACH[$c.id]; clicks=$k; lpv=$l; leads=$d } }
}
$gen=(Get-Date).ToString('dd/MM/yyyy HH:mm')
$obj=[pscustomobject]@{ generatedAtBR=$gen; taxMultiplier=$TAX; account='CA 01 - Giacobelli'; dateMin=$dates[0]; dateMax=$dates[-1]; campaigns=$campOut; grain=$grain }
$json=$obj | ConvertTo-Json -Depth 6 -Compress

# ---- window.DASH_CAFE: mesmo formato da dash padrao SDC (gasto CRU, imposto e toggle no front) ----
# Leads vem do Meta como CONTAGEM por anuncio x dia (MCP nao traz nome/e-mail) -> 1 registro por lead, sem dados pessoais.
# cd = denominador da conversao: campanha de SITE = LPV (leads/LPV) · campanha de FORM nativo = cliques (leads/cliques).
$cMeta=@(); $cLeads=@()
foreach($r in $raw){ $c=$byId[[string]$r[1]]
  $cdv=$(if($c.kind -eq 'lp'){[int]$r[8]}else{[int]$r[7]})
  $cMeta += [pscustomobject]@{ d=[string]$r[0]; camp=$c.name; adset=[string]$r[2]; ad=[string]$r[3]; sp=[math]::Round([double]$r[4],2); im=[int]$r[5]; cl=[int]$r[7]; rc=[int]$r[6]; lp=[int]$r[8]; cd=$cdv }
  for($n=0;$n -lt [int]$r[9];$n++){ $cLeads += [pscustomobject]@{ d=[string]$r[0]; src='meta'; plat=''; camp=$c.name; adset=[string]$r[2]; ad=[string]$r[3]; trk=1; perfil=''; area='' } }
}
$cBuild=[pscustomobject]@{ generated_at_brt=$gen; build_id=(Get-Date).ToUniversalTime().ToString('yyyyMMddHHmmss'); today=(Get-Date).ToString('yyyy-MM-dd')
  date_min=$dates[0]; date_max=$dates[-1]; tax_factor=$TAX; client_name='Giaco'; main_product=('Caf'+[char]0x00E9+' '+[char]0x00B7+' Meta MCP')
  sample_min_spend=100.0; sample_min_leads=3; top_ads_n=10; meta_cpl=$null; volume_min_amostral=3; n_dias_corte=5; source='mcp' }
Remove-TypeData System.Array -ErrorAction SilentlyContinue
$dJson=([pscustomobject]@{ build=$cBuild; leads=$cLeads; meta=$cMeta }) | ConvertTo-Json -Depth 5 -Compress
[IO.File]::WriteAllText("$root\data-cafe.js",("window.SALA_CAFE="+$json+";`nwindow.DASH_CAFE="+$dJson+";"),(New-Object Text.UTF8Encoding($false)))
foreach($c in $campOut){ Write-Host ("{0}: gasto c/imposto=R$ {1} | impr={2} | alcance={3} | cliques={4} | LPV={5} | leads={6}" -f $c.short,$c.totals.spend,$c.totals.impr,$c.totals.reach,$c.totals.clicks,$c.totals.lpv,$c.totals.leads) }
Write-Host ("CAFE: {0}..{1} | linhas={2}" -f $dates[0],$dates[-1],$grain.Count)
