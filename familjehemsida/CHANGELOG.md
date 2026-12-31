# Ändringar

## 0.22.0
- Fyra ringar: Vi två, Huset, Nära och Vänner. Ny ring Nära för släkt och närmaste vänner.
- "Vem ser det här?" med samma fyra svar när man lägger upp bilder och väljer vem som ser en resa. Nya vardagsbilder är förvalda till Nära.
- Barnen hemma ser bara listor ni delar med huset, och listor de själva skapar. Ny knapp "Vem ser listan?".
- Familjen-sidan grupperad per ring, och "Visa som" för Huset, Nära och Vänner.

## 0.21.2
- Ikonfilerna har fått nya namn, så att iPhone och webbläsare inte visar den gamla bergsikonen från sitt minne.

## 0.21.1
- Färgerna är nu Hästhagen för alla (honung, smörgult och sommarhimmel). Ikonen efter huset ligger kvar.

## 0.21.0
- Temat Huset gäller nu för alla, och sidan har en ny ikon ritad efter huset: vitt med rött tak, skorsten och staket mot blå himmel. De andra temana går fortfarande att prova under Familjen → Utseende.

## 0.20.2
- Nytt tema att prova: Huset, med färgerna från huset i sommarsol (vitt, takrött och himmelsblått).

## 0.20.1
- Hästhagen är varmare och somrigare: honung, smörgult och klarblå sommarhimmel.

## 0.20.0
- Prova nya färgteman under Familjen → Utseende: Trädgården, Delsjön och Hästhagen (plus nuvarande Mossa). Bara du ser ditt val tills en admin väljer "Använd för alla".

## 0.19.0
- "Vem ser resan?" ligger nu överst på varje resa: Bara vi två, Familjen eller Alla.
- "Bara vi två" betyder att resan inte blir någon berättelse. Barn och gäster ser den inte, och bilder därifrån hamnar i Bilder. Ni har kvar planen och packlistan. Nya resor från mejlen börjar som "Bara vi två".
- Varsin packlista: Richards gamla lista blir hans egen, varje boende får en egen, och "Gemensamt att packa" är för sådant som bara en behöver ta med. Under Packa på en resa kan de nya listorna läggas till med ett tryck.

## 0.18.0
- Ny överblick: menyn heter Hem, Resor, Bilder, Listor och Mer. Under Mer ligger Kalender, Hemma, Praktiskt och Familjen, var och en med en kort förklaring.
- Resor syns för alla (för gäster bara de resor ni delar). Varje resa har flikarna Berättelsen, Planen och Packa. Planen och packlistan ser bara ni som bor här. Nya resor får automatiskt en egen sida, som bara familjen ser tills ni ändrar det.
- Bilder är vardagens bilder. För varje bild väljer du om alla ni bjudit in ska se den, eller bara familjen.
- Startsidan har tydliga avsnitt: Just nu, Senaste bilderna, Att göra och handla, Veckobrevet, Den här veckan, Kommande resor, Huset just nu och Fäst. Gäster får en kort förklaring av hur sidan fungerar.
- Varje sida har en mening under rubriken som säger vad man kan göra där.

## 0.17.1
- Kameran: "Live" visar en ny bild varje sekund i stället för en ström som blev svart bakom Cloudflare. Bara mediumströmmen visas.
- Mobilmenyn har fått "Mer" med Resor och Praktiskt, som inte gick att nå på telefonen.

## 0.17.0
- Borta-läge under Hemma: på av sig självt under resor och när ingen av er har varit hemma på 12 timmar, eller på och av för hand.
- När det är på får de boende push och mejl om värmepumpen får fel eller slutar svara, en nätverksenhet går ner eller det blir kallare inne än gränsen (15° från början). Ett larm per problem och ett meddelande när det är bra igen. Knapp för testlarm.

## 0.16.0
- Packlista och "Innan vi åker": mallar under Listor som kopieras till en resa med ett tryck under Resor. Sakerna i "Innan vi åker" får datum räknat från avresan och dyker upp på startsidan när det närmar sig.
- Packlistan är sorterad i kategorier och hämtas en gång från HA-listan "Packmall". Bara ni som bor här ser listorna.

## 0.15.0
- Resan live: ett album som är en resa får en egen sida med dag, var ni är nu, rutten med bilderna från varje stopp och de senaste inläggen. Kopplas automatiskt till resan i HA med samma namn, eller väljs under Ändra album.
- Gissa och rösta på resan. Resultatet syns när man har svarat, och den som frågade avslöjar rätt svar.
- Följ resan: ett mejl kl. 20 med dagens bilder, högst ett om dagen.
- Gäster ser inte var ni bor eller datum framåt.

## 0.14.0
- Uppladdning som klarar dåligt nät: stora bilder krymps i telefonen först, och det som inte kommer fram sparas i telefonen och skickas av sig självt när nätet är bättre (även om appen stängts emellan).
- En ruta överst visar när något väntar på att skickas, med knappen "Försök nu".

## 0.13.0
- Album i Berättelser. Alla tidigare inlägg ligger i det löpande albumet "Vad händer på Gundla mosse". Välj album högst upp i flödet och när du lägger upp något.
- Synlighet per album: alla (även gäster), huset (ni och barnen) eller bara ni som bor här. Spärren gäller också bilder, notiser och mejl.
- "Se sidan som andra ser den" under Familjen: visa som gäst eller som barnen, och avsluta med knappen högst upp.

## 0.12.1
- Rättat: appen startade inte när gmail_address var tom.

## 0.12.0
- Dagens bild: en bild och en rad, klart på en halv minut (knapp på startsidan och i Berättelser).
- "Meddela alla" är en ruta på inlägget, tom från början. Då får alla som följer en notis och ett mejl med bilden. Går att göra i efterhand från ⋯, en gång per inlägg.
- Mejlutskick via Gmail (nya inställningar gmail_address och gmail_app_password). Till familj och vänner bara när admin slår på det; annars bara till boende. Testmejl under Familjen.
- Personlig länk för familj och gäster: in med ett tryck, utan lösenord. Gäller 180 dagar och kan återkallas.
- "Nytt sedan sist" på startsidan och Ny-märke i flödet. Notis när någon svarar där du har kommenterat.

## 0.11.0
- Ny roll **Familj** för barnen. De syns under "Vi i huset" tillsammans med er, men ser inte kalendrar, resplan, Hemma, listor eller veckobrev.
- Vänner ser bara huset och sig själva, och ingen lista över andra som har tillgång. Den som kommenterar eller reagerar syns fortfarande med namn.
- Inbjudningar och godkännanden kan ge rollen Familj.

## 0.10.2
- Berättelser: ny ⋯-meny på varje inlägg i flödet och på inläggssidan. Där finns Öppna, Redigera, Ta bort bilden eller filmen som visas, och Ta bort inlägget. Sidan frågar alltid först.
- Namnet överst på ett inlägg leder nu till själva inlägget.

## 0.10.1
- Veckobrev: händelser som sträcker sig över flera dagar, eller som började före veckan, beskrivs nu rätt i underlaget.

## 0.10.0
- Veckobrev på startsidan (bara boende). Det skrivs på söndagskvällar utifrån kommande veckans kalendrar, väder, öppna att-göra-punkter och resor.
- Hemsidan lägger underlaget i HA-listan "Veckobrev" var 30:e minut. Jobbhändelser skickas bara som upptagna tider, utan rubrik eller plats.

## 0.9.0
- Kalender: lägg till och ta bort händelser direkt på sidan, och ändringarna syns i Google Kalender på en gång. Varje boende kopplar sin Google Kalender under Familjen → Mina kalendrar och väljer vilken kalender nya händelser hamnar i.
- Vid återkommande händelser väljer man "bara denna gång" eller "hela serien". Kopior från jobbkalendern går inte att ta bort.
- Den kopplade kalendern läses direkt från Google. iCal-adressen används bara som reserv.

## 0.8.3
- Berättelser: alla som bor här kan ta bort och redigera inlägg och kommentarer, även andras. Gäster kan bara ta bort sitt eget. Enskilda bilder och filmer tar man bort under Redigera. Sidan frågar alltid först.

## 0.8.2
- Sidorna uppdaterar sig själva: när appen tas fram igen, och varje minut på startsidan, i berättelser, listor, kalendern och resor. Ingen uppdatering sker medan någon skriver, laddar upp eller tittar på film.
- När en ny version är installerad laddas sidan om tyst vid nästa tillfälle.
- Familjen → Medlemmar: admin kan **slå ihop** två konton. Allt innehåll och Google-kopplingen flyttas till det konto man väljer.

## 0.8.1
- Resor: ny ruta **Inte klart ännu** per resa (obekräftade ombokningar, nätter utan boende, flyg som inte hittas i mejlen). Startsidan visar hur många punkter som är öppna.

## 0.8.0
- Ny sida **Resor** (bara boende): kommande resor med flyg och boende i tidsordning och nedräkning. Syns också på startsidan och överst i Kalendern.
- Resorna hämtas från listan "Resor" i Home Assistant, som uppdateras varje morgon från resemejlen. Hemsidan har ingen åtkomst till mejlen.

## 0.7.0
- Ny ruta **Nätverk** på Hemma: "9 av 9 enheter uppe" för router, switchar och accesspunkter (UniFi), samt antal enheter på wifi.
- Går någon nätverksenhet ner visas en röd varning högst upp på Hemma och på startsidan, med namn och sedan när.

## 0.6.2
- Återställning av admin-lösenord via `reset_admin_password` sker nu bara en gång. Tidigare loggades du ut vid varje omstart så länge fältet var ifyllt.
- Google-inloggningen loggar vad som händer, för enklare felsökning.

## 0.6.1
- Fler reaktioner: 🎉 🥳 ☀️ 🏖️ 🌴 ☔ 🌧️ ❄️ 🍻 👍 🔥 🙏.
- Värmepumpen visar samma läge som HA (driftsensorn) och kompressorns varvtal. IVT:s egen status sa felaktigt "vilar".
- www.gundlamosse.se skickas vidare till gundlamosse.se, så att Google-inloggningen fungerar oavsett adress.
- Rättat: inställningen public_url lästes aldrig in av appen.

## 0.6.0
- Reaktioner med smileys på inlägg: ❤️ 😍 😂 😮 👏 😢. Tryck på hjärtat för ❤️. Håll inne eller tryck på smileyn för att välja. Tryck på namnen för att se vem som reagerat med vad.
- Film i berättelser (MP4/MOV, max 100 MB, ungefär 1–2 minuter). Filmen sparas som den är, med en förhandsbild, och kan blandas med bilder i samma inlägg.

## 0.5.1
- Effekt, förbrukning och elkostnad döljs när ingen elmätare finns i HA. Elpriset visas som förut.
- Tidigare loggade mätarvärden raderas. De kom från fel hushåll (gamla Tibber Pulse).

## 0.5.0
- Flera kalendrar per person, t.ex. Privat och Jobb, var och en med eget namn och egen färg. Läggs till under Familjen → Mina kalendrar.
- Kalendern visar vilken kalender en händelse kommer från. Färgen på strecket följer kalendern.
- En redan kopplad kalender flyttas över automatiskt med namnet "Privat".

## 0.4.1
- Kalenderadressen kontrolleras direkt när du sparar, och du får ett begripligt fel (t.ex. om det är den publika adressen i stället för den hemliga). Mellanslag i adressen tas bort.

## 0.4.0
- Ny sida **Hemma** (bara för boende): väder, vem som är hemma, elpris per timme, elkostnad idag och hittills i månaden, värmepump, innetemperaturer och kamera (live).
- Startsidan visar en statusrad med utetemperatur, elpris, el idag och vem som är hemma, samt de närmaste kalenderhändelserna.
- **Inköpslistor** uppdelade på Mataffär, Bygghandel, Nätet och Övrigt.
- **Gemensam kalender**: varje boende klistrar in sin hemliga iCal-adress under Familjen → Min kalender.
- Admin kan ange elpåslag (öre/kWh) under Familjen → Elpris.
- Appen behöver åtkomst till Home Assistant. Godkänn om HA frågar.

## 0.3.0
- Berättelser är nu ett flöde med flera bilder per inlägg, gilla (även dubbeltryck) och kommentarer.
- Gäster kan lägga upp egna inlägg.
- Push-notiser vid nya inlägg och kommentarer. Ställs in under Familjen. På iPhone måste sidan läggas till på hemskärmen.

## 0.2.4
- Google-knappen visas inte längre när sidan öppnas via hemnätet. Google godtar bara den publika adressen.

## 0.2.3
- Ett befintligt konto kan kopplas till ett Google-konto.

## 0.2.2
- Ny inställning `reset_admin_password` för att återställa ett glömt admin-lösenord.

## 0.2.1
- Appen stängs ner snyggt vid stopp och omstart.

## 0.2.0
- Roller: admin, boende och gäst. Nya konton godkänns av admin.
- Inloggning med Google.
- Inbjudningslänkar.
- Ny varm design med bilder på huset. Separata vyer för gäster och boende.

## 0.1.0
- Första versionen: listor, berättelser, praktiskt och familjesida.
