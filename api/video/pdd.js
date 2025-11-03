const axios = require('axios')
const cheerio = require('cheerio')

module.exports = async (req, res) => {
  // 设置CORS头部，允许小程序访问
  res.setHeader('Access-Control-Allow-Origin', '*')
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  
  // 处理OPTIONS预检请求
  if (req.method === 'OPTIONS') {
    res.status(200).end()
    return
  }
  
  if (req.method !== 'POST') {
    return res.status(405).json({ 
      success: false,
      message: 'Method not allowed' 
    })
  }
  
  try {
    const { goodsId, psParam, originalUrl } = req.body
    
    if (!originalUrl) {
      return res.json({
        success: false,
        message: '缺少原始链接'
      })
    }
    
    console.log('🌐 开始请求页面:', originalUrl)
    
    const response = await axios.get(originalUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 14_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/14.0 Mobile/15E148 Safari/604.1',
        'Referer': 'https://mobile.yangkeduo.com',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      timeout: 20000
    })
    
    const html = response.data
    let videoUrl = null
    
    // 使用cheerio解析HTML
    const $ = cheerio.load(html)
    
    // 查找video标签
    $('video').each((i, elem) => {
      const src = $(elem).attr('src') || $(elem).attr('data-src') || $(elem).attr('data-video')
      if (src) {
        videoUrl = src
        return false
      }
    })
    
    // 从JavaScript变量中提取
    if (!videoUrl) {
      const patterns = [
        /videoUrl["']?\s*[:=]\s*["']([^"']+)["']/i,
        /video_url["']?\s*[:=]\s*["']([^"']+)["']/i,
        /videoUrl\s*[:=]\s*["']([^"']+)["']/i,
        /https?:\/\/[^"'\s]+\.mp4[^"'\s]*/gi,
        /https?:\/\/[^"'\s]+\.m3u8[^"'\s]*/gi
      ]
      
      for (const pattern of patterns) {
        const matches = html.match(pattern)
        if (matches) {
          videoUrl = matches[1] || matches[0]
          break
        }
      }
    }
    
    // 处理相对路径
    if (videoUrl) {
      if (videoUrl.startsWith('//')) {
        videoUrl = 'https:' + videoUrl
      } else if (videoUrl.startsWith('/')) {
        videoUrl = 'https://mobile.yangkeduo.com' + videoUrl
      }
    }
    
    if (videoUrl) {
      res.json({
        success: true,
        data: {
          videoUrl: videoUrl,
          title: '商品视频',
          cover: '',
          duration: 0
        }
      })
    } else {
      res.json({
        success: false,
        message: '未找到视频，该商品可能没有视频'
      })
    }
  } catch (error) {
    console.error('提取失败:', error)
    res.json({
      success: false,
      message: error.message || '提取失败'
    })
  }
}

