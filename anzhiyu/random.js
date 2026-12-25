var posts=["2024/08/04/解决方案/","2024/08/04/Markdown语法与外挂标签写法汇总/","2022/12/20/bj1/","2022/12/20/xg/","2022/12/20/jxjjc/","2022/12/21/wdxm1/"];function toRandomPost(){
    pjax.loadUrl('/'+posts[Math.floor(Math.random() * posts.length)]);
  };