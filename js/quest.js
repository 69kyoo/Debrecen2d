/* ============================================================
   DEBRECEN 8 BIT — story & interactions
   Four keepers of the square's memory: Erzsi the guide, Barna
   the barista, Lajos the tram driver and Marta the usher.
   ============================================================ */
(function () {
  'use strict';

  const G = window.G8;
  const UI = G.UI;

  function say(who, texts, onClose) {
    UI.startDialog(who, texts, onClose);
  }

  function remainingHint() {
    return 'MEMORIES FOUND: ' + G.shardCount() + '/4.';
  }

  // ---------------------------------------------------------- keepers
  const scripts = {
    erzsi() {
      if (!G.flags.shards.erzsi) {
        say('ERZSI', [
          'ISTEN HOZOTT, RICHARD. YOU WALK LIKE SOMEONE WHO FORGOT WHY HE CAME BACK.',
          'THIS IS KOSSUTH TER. THE CREAM GIANT IS THE NAGYTEMPLOM: TWIN TOWERS, TWO CENTURIES AND ONE VERY STUBBORN BELL.',
          'THE CITY KEEPS FOUR MEMORIES OF THIS SQUARE. I KEEP THE SQUARE. BARNA KEEPS THE MORNING, LAJOS THE TRAM, MARTA THE CURTAIN.',
          'BRING ALL FOUR TO THE BELL AND THE OLD THING WILL FINALLY SPEAK. GO ON. I WILL BE RIGHT HERE, EXPLAINING THINGS TO PIGEONS.'
        ], () => G.giveShard('erzsi'));
      } else if (G.allShards()) {
        say('ERZSI', [
          'YOU HAVE THEM ALL. I CAN FEEL IT FROM HERE, LIKE SOMEONE OPENED A WINDOW.',
          'THE CHURCH DOOR IS BEHIND ME. THE ROPE HANGS BY THE ALTAR. DO NOT PULL IT LIKE A BELL. PULL IT LIKE AN APOLOGY.'
        ]);
      } else {
        say('ERZSI', [
          'THE STONE REMEMBERS FOR US. WALK SLOWLY AND YOU WILL HEAR IT.',
          remainingHint() + ' THE CAFE IS ACROSS PIAC UTCA. THE TRAM STOP IS BEHIND YOU. THE THEATRE IS SOUTH-EAST.'
        ]);
      }
    },

    barna() {
      if (!G.flags.shards.barna) {
        say('BARNA', [
          'BLACK SHEEP. BEST COFFEE ON PIAC UTCA. ALSO THE ONLY COFFEE ON PIAC UTCA.',
          'A MEMORY? FINE. A MAN ORDERED A SHORT BLACK HERE EVERY MORNING FOR THIRTY YEARS. THEN ONE DAY HE ORDERED TWO.',
          'HE SAID THE SECOND CUP WAS FOR THE SQUARE. I NEVER CHARGED HIM. TAKE THAT ONE WITH YOU.'
        ], () => G.giveShard('barna'));
      } else if (G.allShards()) {
        say('BARNA', [
          'FOUR MEMORIES. THAT DESERVES A CUP. ON THE HOUSE, WHICH IS ALSO THE SQUARE.',
          'WHEN YOU RING THAT BELL, DO IT BEFORE THE MILK FOAM SETTLES. IT TASTES BETTER.'
        ]);
      } else {
        say('BARNA', ['THE COFFEE IS WARM AND THE SQUARE IS PATIENT. ' + remainingHint()]);
      }
    },

    lajos() {
      if (!G.flags.shards.lajos) {
        say('LAJOS', [
          'LINE TWO. THIRTY-ONE YEARS ON THIS RAIL. I KNOW EVERY STONE BY THE SOUND IT MAKES UNDER THE WHEELS.',
          'THE BELL ON THIS TRAM? I RING IT AT THE THEATRE STOP AND THE WHOLE SQUARE LOOKS UP. THAT IS THE ONLY POWER I EVER WANTED.',
          'HERE. THE SOUND OF A CITY TURNING ITS HEAD. KEEP IT DRY.'
        ], () => G.giveShard('lajos'));
      } else if (G.allShards()) {
        say('LAJOS', [
          'ALL FOUR? THEN THE NEXT THING YOU RING WILL NOT BE MY LITTLE TRAM BELL.',
          'I WILL HOLD THE DOORS. TAKE YOUR TIME.'
        ]);
      } else {
        say('LAJOS', ['THE RAILS HUM WHEN SOMETHING IS MISSING. ' + remainingHint()]);
      }
    },

    marta() {
      if (!G.flags.shards.marta) {
        say('MARTA', [
          'THE CSOKONAI. 1865. REBUILT TWICE. STILL STANDING, LIKE MOST GOOD IDEAS IN THIS TOWN.',
          'WHEN THE LIGHTS GO DOWN I COUNT THE AUDIENCE BY THE COATS THEY LEAVE. THREE HUNDRED COATS. THREE HUNDRED SMALL COURAGES.',
          'THAT IS MY MEMORY: A WHOLE CITY HOLDING ITS BREATH. NOW GO AND MAKE THE BELL BREATHE.'
        ], () => G.giveShard('marta'));
      } else if (G.allShards()) {
        say('MARTA', [
          'THE HOUSE IS FULL TONIGHT. THE USHERS HAVE BEEN TOLD TO EXPECT A BELL.',
          'GO. THE CURTAIN WAITS FOR NO ONE, NOT EVEN A MAN WITH FOUR MEMORIES.'
        ]);
      } else {
        say('MARTA', ['THE PLAY STARTS IN AN HOUR. ' + remainingHint()]);
      }
    },

    pista() {
      if (G.allShards()) {
        say('PISTA', [
          'I HEARD YOU COLLECTING STORIES. THE PIGEONS HEARD TOO. THEY ARE TERRIBLE GOSSIPS.',
          'PLAY THE BELL LIKE A FINAL CHORD. LET IT RING LONGER THAN IT SHOULD.'
        ]);
      } else {
        say('PISTA', [
          'I PLAY FOR THE PIGEONS. THEY ARE THE ONLY CRITICS WHO STAY FOR THE WHOLE SET.',
          'IF YOU ARE LOOKING FOR THE OLD STORIES, ASK ERZSI BY THE STATUE. SHE KNOWS EVERYTHING AND CHARGES NOTHING.',
          remainingHint()
        ]);
      }
    },

    anna() {
      if (G.allShards()) {
        say('ANNA', ['FOUR MEMORIES. THE SQUARE IS GOING TO BE UNBEARABLE ABOUT THIS.']);
      } else {
        say('ANNA', [
          'THE MAP BY THE TRAM STOP SHOWS THE WHOLE BELVAROS. PRESS M ANY TIME. I WON\'T TELL.',
          'THE CAFE, THE TRAM, THE THEATRE, THE SQUARE. FOUR PLACES, FOUR PEOPLE. FUNNY, ISN\'T IT?'
        ]);
      }
    },

    bela() {
      say('BELA', [
        'I FED THESE PIGEONS BEFORE YOU WERE BORN. THEY STILL DON\'T KNOW MY NAME.',
        'WHEN I WAS A BOY THE TRAM WAS YELLOW AND THE SQUARE SMELLED OF COAL. NOW IT SMELLS OF COFFEE. PROGRESS.'
      ]);
    },

    zsofia() {
      say('ZSOFIA', [
        'IF YOU SEE A BLUE SCARF IN THE FORUM, IT IS MINE. I HAVE DECIDED TO LET THE CITY KEEP IT.',
        'THAT IS HOW IT WORKS HERE. YOU LEAVE SOMETHING SMALL AND THE SQUARE REMEMBERS IT FOR YOU.'
      ]);
    }
  };

  function npcDialog(npc) {
    const id = npc.def.id;
    if (scripts[id]) scripts[id]();
    else say(npc.def.name, ['A FRIENDLY NOD. THE SQUARE IS FULL OF THOSE TODAY.']);
  }

  // ---------------------------------------------------------- places
  function enterChurch() {
    window.Audio8.sfx('door');
    G.saveGame();
    G.fadeTo(() => {
      G.setArea('church', G.AREAS.church.spawn, 1);
    });
  }

  function exitChurch() {
    window.Audio8.sfx('door');
    G.fadeTo(() => {
      G.setArea('outdoor', { x: 29.5 * 16, y: 38 * 16, dir: 0 }, 0);
    });
  }

  function ringBell() {
    if (G.flags.bells) {
      say('RICHARD', ['THE BELL RINGS WHEN YOU PULL. THE SQUARE ANSWERS. THERE IS NOTHING LEFT TO PROVE.']);
      return;
    }
    if (!G.allShards()) {
      say('RICHARD', [
        'THE ROPE IS TIED HIGH ABOVE THE ALTAR. THE BELLS STAY SILENT UNTIL THE CITY REMEMBERS.',
        remainingHint() + ' FIND ERZSI, BARNA, LAJOS AND MARTA.'
      ]);
      window.Audio8.sfx('deny');
      return;
    }
    UI.startEnding();
  }

  const places = {
    church_door: enterChurch,
    exit: exitChurch,
    bell_rope: ringBell,
    altar() {
      say('RICHARD', ['YOU FOLD YOUR HANDS. THE STONE IS COLD AND THE SILENCE IS WARM.']);
    },
    organ() {
      say('RICHARD', ['THE ORGAN PIPES ARE COLD. ONE OF THEM HUMS WHEN THE DOOR SLAMS. THE SEXTON SAYS IT IS THE BUILDING CLEARING ITS THROAT.']);
    },
    info() {
      UI.openMap();
    },
    statue() {
      say('RICHARD', ['KOSSUTH STANDS WITH ONE ARM OUT, AS IF HE IS STILL EXPLAINING SOMETHING. THE PIGEONS LISTEN MORE THAN WE DO.']);
    },
    topiary() {
      say('RICHARD', ['THREE CLIPPED BALLS OF BOXWOOD, ARRANGED LIKE A SMALL GREEN FAMILY. THE MIDDLE ONE IS CLEARLY IN CHARGE.']);
    },
    cafe() {
      say('RICHARD', ['FRESH COFFEE, WARM PALACSINTA AND A RADIO PLAYING SOMETHING OLD. THE TABLES FACE THE SQUARE ON PURPOSE.']);
    },
    poster() {
      say('RICHARD', ['TONIGHT: AZ EMBER TRAGEDIAJA. SOLD OUT. THE USHER SAYS THERE IS ALWAYS ONE EMPTY SEAT, AND NOBODY KNOWS WHO IT IS FOR.']);
    },
    pond() {
      say('RICHARD', ['DUCKS PATROL THE WATER IN A STRICT LOOP. ONE OF THEM IS CLEARLY THE MANAGER.']);
    },
    tram_wait() {
      const near = G.tram.stopped && Math.abs(G.tram.y - G.player.y) < 420;
      if (near) {
        say('RICHARD', ['THE NUMBER TWO ARRIVES WITH A SIGH AND A BELL. THE DOORS OPEN. NOBODY GETS ON. NOBODY GETS OFF.']);
      } else {
        say('RICHARD', ['THE RAILS HUM. THE NEXT TRAM IS SOMEWHERE NORTH OF HERE, TAKING ITS TIME.']);
      }
    },
    flag() {
      say('RICHARD', ['RED, WHITE, GREEN. THE WIND SNAPS IT STRAIGHT FOR A SECOND, THEN LOSES INTEREST.']);
    }
  };

  function interact(nearby) {
    if (!nearby) return;
    if (nearby.type === 'npc') {
      npcDialog(nearby.npc);
      return;
    }
    const fn = places[nearby.item.id];
    if (fn) fn();
  }

  G.quest = { interact, npcDialog, enterChurch, exitChurch, ringBell };
})();
