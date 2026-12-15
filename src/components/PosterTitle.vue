<template>
  <div class="poster-title">
    <h1 class="sr-only">CHAINSAW MAN</h1>
    <svg viewBox="0 0 622 94" fill="#fff0cc" fill-rule="evenodd" aria-hidden="true">
      <!-- Slanted, cut-corner lettering drawn on an 88-unit cap height. -->
      <g transform="translate(15 3) skewX(-9)">
        <path d="M9 0H43L51 8V32H31V17H21V71H31V55H51V80L43 88H9L0 79V9Z"/>
        <path transform="translate(55)" d="M0 0H20V34H31V0H51V88H31V52H20V88H0Z"/>
        <path transform="translate(109)" d="M10 0H44L54 88H33L32 73H21L20 88H0ZM26 14L22 56H31L28 14Z"/>
        <path transform="translate(166)" d="M0 0H20V88H0Z"/>
        <path transform="translate(191)" d="M0 0H20L34 45L32 0H51V88H31L17 44L19 88H0Z"/>
        <path transform="translate(246)" d="M8 0H43L51 8V28H31V17H20V30L51 50V80L43 88H8L0 80V59H20V71H31V58L0 38V8Z"/>
        <path transform="translate(300)" d="M10 0H44L54 88H33L32 73H21L20 88H0ZM26 14L22 56H31L28 14Z"/>
        <path transform="translate(353)" d="M0 0H20L23 59L30 0H46L53 59L56 0H76L67 88H44L38 44L32 88H9Z"/>
        <g fill="#ff6036">
          <path transform="translate(443)" d="M0 0H26L34 39L42 0H68V88H49L50 38L39 88H29L18 38L19 88H0Z"/>
          <path transform="translate(514) scale(.8 1)" d="M10 0H44L54 88H33L32 73H21L20 88H0ZM26 14L22 56H31L28 14Z"/>
          <path transform="translate(560) scale(.86 1)" d="M0 0H20L34 45L32 0H51V88H31L17 44L19 88H0Z"/>
        </g>
      </g>
    </svg>
    <div class="poster-caption" lang="ja" aria-hidden="true">チェンソーマン</div>
  </div>
</template>

<style scoped>
.poster-title{width:48%;margin-left:auto;transform:rotate(-3deg);filter:drop-shadow(0 5px 0 #21090480)}
svg{width:100%;display:block}
.poster-caption{display:flex;align-items:center;gap:1em;color:#ffeaca;font-size:clamp(13px,1.4vw,23px);font-weight:900;line-height:1.4;letter-spacing:.35em;margin-top:2%}
.poster-caption::before,.poster-caption::after{content:'';flex:1;height:.46em;background:repeating-linear-gradient(-60deg,#ff6036 0 .42em,transparent .42em .65em)}
@media(max-width:700px){
  .poster-title{width:58%}
  .poster-caption{font-size:clamp(10px,2.5vw,14px);gap:.5em;letter-spacing:.15em}
}
</style>
