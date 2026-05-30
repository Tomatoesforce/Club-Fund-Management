<template>
	<view class="uni-container">
		<view v-if="loading" class="uni-loading">加载中...</view>
		<view v-else-if="!club" class="uni-empty">社团不存在</view>
		<view v-else>
			<uni-card>
				<text class="uni-title">基本信息</text>
				<view class="info-row"><text class="label">社团名称：</text><text>{{ club.name }}</text></view>
				<view class="info-row"><text class="label">邀请码：</text><text>{{ club.inviteCode }}</text></view>
				<view class="info-row"><text class="label">月预算：</text><text>¥{{ (club.budget / 100).toFixed(2) }}</text></view>
				<view class="info-row"><text class="label">状态：</text><text>{{ club.status === 0 ? '启用' : '禁用' }}</text></view>
			</uni-card>

			<uni-card>
				<text class="uni-title">财务概览</text>
				<view class="info-row"><text class="label">已支出：</text><text>¥{{ (totalExpense / 100).toFixed(2) }}</text></view>
				<view class="info-row"><text class="label">预算使用率：</text><text>{{ budgetUsageRate }}%</text></view>
			</uni-card>

			<uni-card>
				<text class="uni-title">成员列表 ({{ memberCount }})</text>
				<uni-table>
					<uni-tr><uni-th>姓名</uni-th><uni-th>角色</uni-th><uni-th>昵称</uni-th><uni-th>加入时间</uni-th></uni-tr>
					<uni-tr v-for="m in members" :key="m._id">
						<uni-td>{{ m.userId }}</uni-td>
						<uni-td>{{ m.role }}</uni-td>
						<uni-td>{{ m.nickname || '-' }}</uni-td>
						<uni-td><uni-dateformat :date="m.joinedAt"></uni-dateformat></uni-td>
					</uni-tr>
				</uni-table>
			</uni-card>

			<uni-card>
				<text class="uni-title">近期交易 (最近20条)</text>
				<uni-table>
					<uni-tr><uni-th>金额</uni-th><uni-th>分类</uni-th><uni-th>状态</uni-th><uni-th>操作人</uni-th><uni-th>日期</uni-th></uni-tr>
					<uni-tr v-for="t in recentTransactions" :key="t._id">
						<uni-td>¥{{ (t.amount / 100).toFixed(2) }}</uni-td>
						<uni-td>{{ t.category }}</uni-td>
						<uni-td>{{ statusText(t.status) }}</uni-td>
						<uni-td>{{ t.operatorName }}</uni-td>
						<uni-td><uni-dateformat :date="t.date"></uni-dateformat></uni-td>
					</uni-tr>
				</uni-table>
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
		return {
			club: null,
			members: [],
			recentTransactions: [],
			totalExpense: 0,
			budgetUsageRate: 0,
			memberCount: 0,
			loading: true
		}
	},
	onLoad(e) {
		if (e.id) this.loadDetail(e.id)
	},
	methods: {
		statusText(s) {
			const map = { pending: '待审批', approved: '已通过', rejected: '已拒绝', reversed: '已冲销' }
			return map[s] || s
		},
		async loadDetail(clubId) {
			try {
				const clubCo = uniCloud.importObject('club-co')
				const result = await clubCo.getClubDetail(clubId)
				this.club = result.club
				this.members = result.members || []
				this.recentTransactions = result.recentTransactions || []
				this.totalExpense = result.totalExpense
				this.budgetUsageRate = result.budgetUsageRate
				this.memberCount = result.memberCount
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
.info-row .label { width: 120px; color: #666; }
.uni-card { margin-bottom: 16px; }
.uni-title { font-size: 18px; font-weight: bold; display: block; margin-bottom: 12px; }
.uni-loading, .uni-empty { text-align: center; padding: 40px; color: #999; }
</style>
