/**
 * Every country and territory where people live, by region (a line starting with #).
 * Each line: two-letter code, the numeric code the globe uses, longitude, latitude, name.
 */
export const COUNTRIES = `
# northern-africa
dz 012 2.7 28.0 Algeria
eg 818 29.9 26.5 Egypt
ly 434 18.1 27.0 Libya
ma 504 -8.7 29.8 Morocco
sd 729 29.9 16.0 Sudan
tn 788 9.6 34.1 Tunisia
eh 732 -12.3 24.2 Western Sahara
# western-africa
bj 204 2.3 9.6 Benin
bf 854 -1.8 12.3 Burkina Faso
cv 132 -24.0 15.9 Cape Verde
ci 384 -5.6 7.6 Côte d'Ivoire
gm 270 -15.4 13.5 Gambia
gh 288 -1.2 7.9 Ghana
gn 324 -10.9 10.4 Guinea
gw 624 -15.0 12.0 Guinea-Bissau
lr 430 -9.3 6.5 Liberia
ml 466 -3.6 17.3 Mali
mr 478 -10.4 20.2 Mauritania
ne 562 9.3 17.4 Niger
ng 566 8.1 9.6 Nigeria
sh 654 -10.0 -23.6 Saint Helena
sn 686 -14.5 14.4 Senegal
sl 694 -11.8 8.6 Sierra Leone
tg 768 1.0 8.5 Togo
# central-africa
ao 024 17.5 -12.3 Angola
cm 120 12.7 5.7 Cameroon
cf 140 20.5 6.6 Central African Republic
td 148 18.6 15.3 Chad
cg 178 15.2 -0.8 Republic of the Congo
cd 180 23.6 -2.9 DR Congo
gq 226 10.3 1.7 Equatorial Guinea
ga 266 11.8 -0.6 Gabon
st 678 6.7 0.4 São Tomé and Príncipe
# eastern-africa
bi 108 29.9 -3.4 Burundi
km 174 43.7 -11.9 Comoros
dj 262 42.6 11.7 Djibouti
er 232 38.9 15.4 Eritrea
et 231 39.6 8.6 Ethiopia
ke 404 37.8 0.6 Kenya
mg 450 46.7 -19.3 Madagascar
mw 454 34.3 -13.2 Malawi
mu 480 57.9 -20.2 Mauritius
yt 175 45.2 -12.8 Mayotte
mz 508 35.6 -17.2 Mozambique
re 638 55.5 -21.1 Réunion
rw 646 29.9 -2.0 Rwanda
sc 690 52.1 -6.5 Seychelles
so 706 45.7 4.7 Somalia
ss 728 30.3 7.3 South Sudan
tz 834 34.8 -6.3 Tanzania
ug 800 32.4 1.3 Uganda
zm 894 27.8 -13.5 Zambia
zw 716 29.9 -19.0 Zimbabwe
# southern-africa
bw 072 23.8 -22.2 Botswana
sz 748 31.5 -26.6 Eswatini
ls 426 28.2 -29.6 Lesotho
na 516 17.2 -22.1 Namibia
za 710 25.2 -29.0 South Africa
# middle-east
bh 048 50.5 26.1 Bahrain
ir 364 54.4 32.5 Iran
iq 368 43.8 33.0 Iraq
il 376 35.0 31.4 Israel
jo 400 36.8 31.2 Jordan
kw 414 47.6 29.3 Kuwait
lb 422 35.9 33.9 Lebanon
om 512 56.1 20.6 Oman
ps 275 35.2 31.9 Palestine
qa 634 51.2 25.3 Qatar
sa 682 44.7 24.1 Saudi Arabia
sy 760 38.5 35.0 Syria
tr 792 35.2 39.1 Türkiye
ae 784 54.3 23.9 United Arab Emirates
ye 887 47.6 15.9 Yemen
# caucasus
am 051 44.9 40.3 Armenia
az 031 47.5 40.3 Azerbaijan
ge 268 43.5 42.2 Georgia
# central-asia
kz 398 67.3 48.4 Kazakhstan
kg 417 74.5 41.5 Kyrgyzstan
tj 762 71.0 38.5 Tajikistan
tm 795 59.5 39.1 Turkmenistan
uz 860 63.3 41.8 Uzbekistan
# southern-asia
af 004 65.9 33.8 Afghanistan
bd 050 90.3 23.8 Bangladesh
bt 064 90.4 27.4 Bhutan
in 356 79.6 22.8 India
lk 144 80.7 7.6 Sri Lanka
mv 462 73.3 3.8 Maldives
np 524 83.9 28.3 Nepal
pk 586 69.2 29.9 Pakistan
# south-eastern-asia
bn 096 114.7 4.5 Brunei
kh 116 104.9 12.7 Cambodia
id 360 117.2 -2.3 Indonesia
la 418 103.8 18.5 Laos
my 458 109.7 3.8 Malaysia
mm 104 96.5 21.1 Myanmar
ph 608 122.9 11.7 Philippines
sg 702 103.8 1.4 Singapore
th 764 101.0 15.1 Thailand
tl 626 125.9 -8.8 Timor-Leste
vn 704 106.3 16.5 Vietnam
# eastern-asia
cn 156 103.4 36.7 China
hk 344 114.1 22.4 Hong Kong
jp 392 137.6 37.4 Japan
mo 446 113.6 22.2 Macau
mn 496 103.1 47.0 Mongolia
kp 408 127.2 40.1 North Korea
kr 410 127.8 36.4 South Korea
tw 158 120.9 23.7 Taiwan
# northern-europe
ax 248 20.1 60.2 Åland Islands
dk 208 10.1 56.0 Denmark
ee 233 25.5 58.7 Estonia
fo 234 -6.9 62.1 Faroe Islands
fi 246 26.2 64.3 Finland
gg 831 -2.5 49.5 Guernsey
is 352 -18.6 65.0 Iceland
ie 372 -8.2 53.2 Ireland
im 833 -4.5 54.2 Isle of Man
je 832 -2.1 49.2 Jersey
lv 428 24.9 56.9 Latvia
lt 440 23.9 55.3 Lithuania
no 578 9.0 61.5 Norway
sj 744 16.0 78.0 Svalbard
se 752 16.3 62.4 Sweden
gb 826 -2.8 54.0 United Kingdom
# western-europe
at 040 14.1 47.6 Austria
be 056 4.6 50.6 Belgium
fr 250 2.4 46.6 France
de 276 10.4 51.1 Germany
li 438 9.5 47.1 Liechtenstein
lu 442 6.1 49.8 Luxembourg
mc 492 7.4 43.7 Monaco
nl 528 4.9 52.2 Netherlands
ch 756 8.2 46.8 Switzerland
# eastern-europe
by 112 28.0 53.5 Belarus
bg 100 25.2 42.8 Bulgaria
cz 203 15.3 49.7 Czechia
hu 348 19.4 47.2 Hungary
md 498 28.5 47.2 Moldova
pl 616 19.4 52.1 Poland
ro 642 25.0 45.8 Romania
ru 643 95.7 66.0 Russia
sk 703 19.5 48.7 Slovakia
ua 804 31.3 49.2 Ukraine
# southern-europe
al 008 20.1 41.1 Albania
ad 020 1.6 42.5 Andorra
ba 070 17.8 44.2 Bosnia and Herzegovina
hr 191 16.4 45.1 Croatia
cy 196 33.0 34.9 Cyprus
gi 292 -5.3 36.1 Gibraltar
gr 300 23.0 39.0 Greece
it 380 12.2 42.7 Italy
xk - 20.9 42.6 Kosovo
mt 470 14.4 35.9 Malta
me 499 19.2 42.8 Montenegro
mk 807 21.7 41.6 North Macedonia
pt 620 -8.6 39.6 Portugal
sm 674 12.4 43.9 San Marino
rs 688 20.8 44.2 Serbia
si 705 14.8 46.1 Slovenia
es 724 -3.7 40.2 Spain
va 336 12.5 41.9 Vatican City
# northern-america
bm 060 -64.8 32.3 Bermuda
ca 124 -96.5 60.4 Canada
gl 304 -41.8 73.1 Greenland
mx 484 -102.2 23.9 Mexico
pm 666 -56.3 46.9 Saint Pierre and Miquelon
us 840 -98.5 39.5 United States
# central-america
bz 084 -88.7 17.2 Belize
cr 188 -84.2 10.0 Costa Rica
sv 222 -88.9 13.7 El Salvador
gt 320 -90.4 15.7 Guatemala
hn 340 -86.6 14.8 Honduras
ni 558 -85.0 12.8 Nicaragua
pa 591 -80.1 8.5 Panama
# caribbean
ai 660 -63.1 18.2 Anguilla
ag 028 -61.8 17.3 Antigua and Barbuda
aw 533 -70.0 12.5 Aruba
bs 044 -76.5 24.2 Bahamas
bb 052 -59.6 13.2 Barbados
bq 535 -68.3 12.2 Caribbean Netherlands
vg 092 -64.5 18.5 British Virgin Islands
ky 136 -80.9 19.4 Cayman Islands
cu 192 -79.0 21.6 Cuba
cw 531 -69.0 12.2 Curaçao
dm 212 -61.4 15.4 Dominica
do 214 -70.5 18.9 Dominican Republic
gd 308 -61.7 12.2 Grenada
gp 312 -61.5 16.2 Guadeloupe
ht 332 -72.7 18.9 Haiti
jm 388 -77.3 18.2 Jamaica
mq 474 -61.0 14.6 Martinique
ms 500 -62.2 16.7 Montserrat
pr 630 -66.5 18.2 Puerto Rico
bl 652 -62.8 17.9 Saint Barthélemy
kn 659 -62.7 17.3 Saint Kitts and Nevis
lc 662 -61.0 13.9 Saint Lucia
mf 663 -63.1 18.1 Saint Martin
vc 670 -61.2 13.2 Saint Vincent and Grenadines
sx 534 -63.1 18.0 Sint Maarten
tt 780 -61.3 10.5 Trinidad and Tobago
tc 796 -71.9 21.8 Turks and Caicos Islands
vi 850 -64.8 18.0 U.S. Virgin Islands
# south-america
ar 032 -64.8 -34.7 Argentina
bo 068 -64.7 -16.7 Bolivia
br 076 -53.2 -10.6 Brazil
cl 152 -71.0 -36.1 Chile
co 170 -73.1 3.9 Colombia
ec 218 -78.8 -1.4 Ecuador
fk 238 -59.4 -51.7 Falkland Islands
gf 254 -53.0 4.0 French Guiana
gy 328 -59.0 4.8 Guyana
py 600 -58.4 -23.2 Paraguay
pe 604 -74.4 -9.1 Peru
sr 740 -55.9 4.1 Suriname
uy 858 -56.0 -32.8 Uruguay
ve 862 -66.2 7.1 Venezuela
# australia-new-zealand
au 036 134.3 -25.8 Australia
nz 554 172.9 -41.7 New Zealand
cx 162 105.6 -10.5 Christmas Island
cc 166 96.8 -12.2 Cocos Islands
nf 574 168.0 -29.0 Norfolk Island
# melanesia
fj 242 178.5 -17.4 Fiji
nc 540 165.7 -21.3 New Caledonia
pg 598 145.2 -6.5 Papua New Guinea
sb 090 159.6 -8.9 Solomon Islands
vu 548 167.7 -16.2 Vanuatu
# micronesia
gu 316 144.8 13.4 Guam
ki 296 -167.0 0.6 Kiribati
mh 584 170.1 7.1 Marshall Islands
fm 583 155.3 7.0 Micronesia
nr 520 166.9 -0.5 Nauru
mp 580 145.6 16.2 Northern Mariana Islands
pw 585 134.3 7.2 Palau
# polynesia
as 016 -170.4 -14.3 American Samoa
ck 184 -158.8 -19.8 Cook Islands
pf 258 -145.0 -15.2 French Polynesia
nu 570 -169.9 -19.0 Niue
pn 612 -128.5 -24.4 Pitcairn Islands
ws 882 -172.2 -13.8 Samoa
tk 772 -171.8 -9.2 Tokelau
to 776 -174.9 -20.1 Tonga
tv 798 179.2 -8.5 Tuvalu
wf 876 -177.1 -13.7 Wallis and Futuna
`;
