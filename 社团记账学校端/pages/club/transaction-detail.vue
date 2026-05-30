<template>
	<view class="uni-container">
		<view v-if="loading" class="uni-loading">加载中...</view>
		<view v-else-if="!tx" class="uni-empty">账单不存在</view>
		<view v-else>
			<uni-card>
				<text class="uni-title">账单详情</text>
				<view class="info-row"><text class="label">所属社团：</text><text>{{ tx.clubName || tx.clubId || '-' }}</text></view>
				<view class="info-row"><text class="label">金额：</text><text>¥{{ (tx.amount / 100).toFixed(2) }}</text></view>
				<view class="info-row"><text class="label">类型：</text><text>{{ tx.type === 'expense' ? '支出' : '收入' }}</text></view>
				<view class="info-row"><text class="label">分类：</text><text>{{ tx.category }}</text></view>
				<view class="info-row"><text class="label">描述：</text><text>{{ tx.description || '-' }}</text></view>
				<view class="info-row"><text class="label">状态：</text><text>{{ statusText(tx.status) }}</text></view>
				<view class="info-row" v-if="tx.rejectReason"><text class="label">拒绝原因：</text><text>{{ tx.rejectReason }}</text></view>
				<view class="info-row"><text class="label">操作人：</text><text>{{ tx.operatorName }}</text></view>
				<view class="info-row"><text class="label">发生日期：</text><text><uni-dateformat :date="tx.date"></uni-dateformat></text></view>
				<view class="info-row" v-if="tx.reviewedBy"><text class="label">审批人：</text><text>{{ tx.reviewedBy }}</text></view>
			</uni-card>
			<view class="uni-button-group">
				<navigator open-type="navigateBack"><button>返回</button></navigator>
			</view>
		</view>
	</view>
</template>

<script>

export default {
	data() {
		return { tx: null, loading: true }
	},
	onLoad(e) {
		if (e.id) this.loadDetail(e.id)
	},
	methods: {
		statusText(s) {
			const map = { pending: '待审批', approved: '已通过', rejected: '已拒绝', reversed: '已冲销' }
			return map[s] || s
		},
		async loadDetail(id) {
			try {
				const clubCo = uniCloud.importObject('club-co')
				this.tx = await clubCo.getTransactionDetail(id)
				if (!this.tx) {
					uni.showModal({ content: '账单不存在', showCancel: false })
				}
			} catch (err) {
				uni.showModal({ content: err.message || '加载失败', showCancel: false })
			} finally {
				this.loading = false
			}
		}
	}
}
</script>

<style lang="scss">
.info-row { display: flex; padding: 8px 0; border-bottom: 1px solid #f0f0f0; }
.info-row .label { width: 100px; color: #666; }
.uni-title { font-size: 18px; font-weight: bold; display: block; margin-bottom: 12px; }
.uni-loading, .uni-empty { text-align: center; padding: 40px; color: #999; }
</style>
