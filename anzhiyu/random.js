var posts=["2024/08/04/解决方案/","2024/08/04/Markdown语法与外挂标签写法汇总/","2022/12/20/bj1/","2022/12/20/xg/","2022/12/20/jxjjc/","2022/12/21/wdxm1/","2023/01/19/2023-1-19-公告/","2023/01/19/2023-1-19-再述/","2024/07/31/2024-7-31-回归之作/"];function toRandomPost(){
    pjax.loadUrl('/'+posts[Math.floor(Math.random() * posts.length)]);
  };