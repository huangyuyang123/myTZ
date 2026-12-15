<template>
  <div class="poster-title">
    <h1 class="sr-only">CHAINSAW MAN</h1>
    <svg class="brush" viewBox="0 0 740 174" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <filter id="ink-edge" x="-5%" y="-15%" width="110%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency=".024 .45" numOctaves="3" result="rough"/>
          <feDisplacementMap in="SourceGraphic" in2="rough" scale="19" xChannelSelector="R" yChannelSelector="G"/>
        </filter>
      </defs>
      <g fill="#050505" filter="url(#ink-edge)">
        <path d="M48 17L371 7L233 15L706 6L665 14L740 15L697 25L745 24L710 35L741 32L711 44L752 49L714 63L738 70L710 80L746 89L706 100L735 104L699 113L731 118L692 130L733 133L668 148L711 152L420 155L565 161L62 162L116 154L12 158L46 146L-5 149L42 136L-4 130L29 121L1 118L35 105L6 99L41 92L-9 86L50 78L-3 70L33 66L2 59L52 47L-9 50L36 39L4 32L80 22Z"/>
        <path d="M16 22L181 6L75 20ZM623 10L740 2L688 11ZM0 165L355 157L201 166ZM542 168L726 150L646 163ZM3 100L27 101L0 109Z"/>
      </g>
    </svg>
    <div class="lettering" aria-hidden="true">
      <svg viewBox="-6 -5 444 104" preserveAspectRatio="none">
        <defs>
          <filter id="dry-ink" x="-10%" y="-20%" width="120%" height="140%">
            <feTurbulence baseFrequency=".22 .036" numOctaves="3" type="fractalNoise" result="noise"/>
            <feDisplacementMap in="SourceGraphic" in2="noise" xChannelSelector="R" yChannelSelector="G" scale="12"/>
          </filter>
        </defs>
      <!-- Slanted, cut-corner lettering drawn on an 88-unit cap height. -->
      <g filter="url(#dry-ink)">
        <path d="M9 0H43L51 8V32H31V17H21V71H31V55H51V80L43 88H9L0 79V9Z"/>
        <path transform="translate(55)" d="M0 0H20V34H31V0H51V88H31V52H20V88H0Z"/>
        <path transform="translate(109)" d="M10 0H44L54 88H33L32 73H21L20 88H0ZM26 14L22 56H31L28 14Z"/>
        <path transform="translate(166)" d="M0 0H20V88H0Z"/>
        <path transform="translate(191)" d="M0 0H20L34 45L32 0H51V88H31L17 44L19 88H0Z"/>
        <path transform="translate(246)" d="M8 0H43L51 8V28H31V17H20V30L51 50V80L43 88H8L0 80V59H20V71H31V58L0 38V8Z"/>
        <path transform="translate(300)" d="M10 0H44L54 88H33L32 73H21L20 88H0ZM26 14L22 56H31L28 14Z"/>
        <path transform="translate(353)" d="M0 0H20L23 59L30 0H46L53 59L56 0H76L67 88H44L38 44L32 88H9Z"/>
      </g>
      </svg>
      <svg viewBox="439 -5 178 104" preserveAspectRatio="none">
        <g filter="url(#dry-ink)">
          <path transform="translate(443)" d="M0 0H26L34 39L42 0H68V88H49L50 38L39 88H29L18 38L19 88H0Z"/>
          <path transform="translate(514) scale(.8 1)" d="M10 0H44L54 88H33L32 73H21L20 88H0ZM26 14L22 56H31L28 14Z"/>
          <path transform="translate(560) scale(.86 1)" d="M0 0H20L34 45L32 0H51V88H31L17 44L19 88H0Z"/>
        </g>
      </svg>
    </div>
    <div class="poster-caption" lang="ja" aria-hidden="true">開けるな。</div>
  </div>
</template>
