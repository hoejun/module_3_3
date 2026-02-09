const express = require('express');
const cors = require('cors');
const axios = require('axios');

const app = express();
const PORT = 3000;

// CORS 설정 - 모든 도메인에서 접근 허용
app.use(cors());
app.use(express.json());

// 종목 코드 매핑 (기업명 -> 종목코드)
const stockCodes = {
    '삼성전자': '005930',
    '현대차': '005380',
    'SK하이닉스': '000660',
    '네이버': '035420',
    '카카오': '035720',
    'LG에너지솔루션': '373220',
    '셀트리온': '068270',
    'POSCO홀딩스': '005490',
    'KB금융': '105560',
    '신한지주': '055550',
    'LG화학': '051910',
    '기아': '000270'
};

// 재무 데이터 (더미 데이터 - 실제로는 별도 API 필요)
const financialData = {
    '005930': { per: 12.5, pbr: 1.2, roe: 9.8, debt: 35 },
    '005380': { per: 5.8, pbr: 0.6, roe: 10.5, debt: 120 },
    '000660': { per: 18.5, pbr: 1.8, roe: 8.2, debt: 45 },
    '035420': { per: 22.0, pbr: 1.5, roe: 7.5, debt: 25 },
    '035720': { per: 15.2, pbr: 1.1, roe: 6.8, debt: 55 },
    '373220': { per: 35.0, pbr: 3.2, roe: 12.5, debt: 40 },
    '068270': { per: 16.8, pbr: 2.1, roe: 13.2, debt: 30 }
};

// 분석 로직
function analyzeStock(code, data, financial) {
    let recommendation = 'hold';
    let confidence = 60;
    let reasons = [];

    const per = financial.per;
    const pbr = financial.pbr;
    const roe = financial.roe;
    const debt = financial.debt;
    const changeRate = parseFloat(data.changeRate);

    // 매수 조건
    if (per < 15 && pbr < 1.5 && roe > 8 && debt < 50) {
        recommendation = 'buy';
        confidence = 85;
        reasons.push('PER/PBR 모두 저평가 구간');
        reasons.push('안정적인 재무구조');
        reasons.push('높은 자기자본이익률 (ROE)');
    } else if (pbr < 1.0) {
        recommendation = 'buy';
        confidence = 80;
        reasons.push('PBR 1배 미만으로 심각한 저평가');
        reasons.push('가치주 투자 관점에서 매력적');
    } else if (per < 10 && debt < 50) {
        recommendation = 'buy';
        confidence = 78;
        reasons.push('낮은 PER로 저평가 상태');
        reasons.push('안정적인 재무구조');
    }

    // 보유 조건
    else if (per < 20 && pbr < 2.0) {
        recommendation = 'hold';
        confidence = 65;
        reasons.push('적정 밸류에이션 구간');
        reasons.push('추가 상승 모멘텀 필요');
    }

    // 매도 조건
    else if (per > 30 || pbr > 3.0) {
        recommendation = 'sell';
        confidence = 70;
        reasons.push('밸류에이션 과도하게 높음');
        reasons.push('단기 급등으로 차익실현 권장');
        reasons.push('조정 후 재매수 전략 추천');
    }

    // 추가 근거
    if (changeRate > 3) {
        reasons.push('최근 강한 상승 모멘텀');
    } else if (changeRate < -3) {
        reasons.push('최근 조정 국면, 저점 매수 기회');
    }

    if (roe > 10) {
        reasons.push(`우수한 수익성 (ROE ${roe.toFixed(1)}%)`);
    }

    if (debt < 30) {
        reasons.push('매우 안정적인 부채비율');
    } else if (debt > 100) {
        reasons.push('높은 부채비율 주의 필요');
    }

    return { recommendation, confidence, reasons };
}

// API: 종목 검색
app.get('/api/stock/:name', async (req, res) => {
    try {
        const companyName = req.params.name;
        const stockCode = stockCodes[companyName];

        if (!stockCode) {
            return res.status(404).json({
                success: false,
                message: '기업 정보를 찾을 수 없습니다'
            });
        }

        // 네이버 금융 API에서 실시간 데이터 가져오기
        const naverUrl = `https://m.stock.naver.com/api/stock/${stockCode}/basic`;
        const response = await axios.get(naverUrl);
        const stockData = response.data;

        // 현재가 결정 (장 마감 여부에 따라)
        const currentPrice = stockData.stockEndType === '1' ? stockData.closePrice : stockData.nowPrice;
        const changePrice = stockData.compareToPreviousClosePrice;
        const changeRate = parseFloat(stockData.fluctuationsRatio) || 0;

        // 재무 데이터
        const financial = financialData[stockCode] || { per: 15, pbr: 1.5, roe: 8, debt: 50 };

        // 분석 수행
        const analysis = analyzeStock(stockCode, {
            price: currentPrice,
            changeRate: changeRate
        }, financial);

        // 최근 6개월 데이터 (간단히 시뮬레이션)
        const priceHistory = [];
        const basePrice = currentPrice;
        for (let i = 5; i >= 0; i--) {
            const variance = (Math.random() - 0.5) * 0.1; // ±5% 범위
            priceHistory.push(Math.round(basePrice * (1 - i * 0.02 + variance)));
        }
        priceHistory[priceHistory.length - 1] = currentPrice; // 마지막은 현재가

        // 응답 데이터
        const result = {
            success: true,
            data: {
                companyName: companyName,
                ticker: `KOSPI: ${stockCode}`,
                price: currentPrice,
                change: `${changePrice >= 0 ? '+' : ''}${changeRate.toFixed(2)}%`,
                changeType: changePrice >= 0 ? 'positive' : 'negative',
                per: financial.per,
                pbr: financial.pbr,
                roe: financial.roe,
                debt: financial.debt,
                recommendation: analysis.recommendation,
                confidence: analysis.confidence,
                reasons: analysis.reasons,
                priceHistory: priceHistory,
                marketCap: stockData.marketValue || 0,
                volume: stockData.accumulatedTradingVolume || 0
            }
        };

        res.json(result);

    } catch (error) {
        console.error('Error fetching stock data:', error.message);
        res.status(500).json({
            success: false,
            message: '데이터를 가져오는 중 오류가 발생했습니다',
            error: error.message
        });
    }
});

// API: 지원하는 종목 목록
app.get('/api/stocks', (req, res) => {
    res.json({
        success: true,
        stocks: Object.keys(stockCodes)
    });
});

// 서버 시작
app.listen(PORT, () => {
    console.log(`\n========================================`);
    console.log(`📊 주식 분석 API 서버 실행 중`);
    console.log(`🌐 서버 주소: http://localhost:${PORT}`);
    console.log(`========================================\n`);
    console.log(`사용 가능한 API:`);
    console.log(`  GET /api/stock/:name - 종목 분석`);
    console.log(`  GET /api/stocks      - 지원 종목 목록`);
    console.log(`\n예시:`);
    console.log(`  http://localhost:${PORT}/api/stock/삼성전자`);
    console.log(`========================================\n`);
});
