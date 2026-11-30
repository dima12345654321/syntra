(function(){
  var els=document.querySelectorAll('.reveal');
  if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('on')});}
  else{
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}})},{rootMargin:'0px 0px -6% 0px'});
    els.forEach(function(e){io.observe(e)});
  }
  var d=new Date(),days=['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'],m=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
  var el=document.querySelector('.clock .d');if(el)el.textContent=days[d.getDay()]+', '+d.getDate()+' '+m[d.getMonth()];
  var t=document.querySelectorAll('.clock .t, .status span:first-child');
  var hh=d.getHours()+':'+('0'+d.getMinutes()).slice(-2);t.forEach(function(x){x.textContent=hh});
})();
