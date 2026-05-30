<template>
	<view class="fix-top-window">
		<view class="uni-header">
			<uni-stat-breadcrumb class="uni-stat-breadcrumb-on-phone" />
			<view class="uni-group">
				<view class="uni-sub-title hide-on-phone"></view>
			</view>
		</view>
		<view class="uni-container">
			<!-- 提示条：初始化db_init.json -->
			<uni-notice-bar v-if="showdbInit" showGetMore showIcon class="mb-m pointer"
				text="检测到您未初始化db_init.json，请先右键uniCloud/database/db_init.json文件，执行初始化云数据库，否则左侧无法显示菜单等数据"
				background-color="#fef0f0" color="#f56c6c" @click="toAddAppId" />

			<view class="uni-stat--x mb-m" style="padding: 16px;">
				<view class="uni-stat-card-header" style="margin-bottom: 16px;">社团数据概览</view>
				<view v-if="clubStatsLoading" class="uni-loading">加载中...</view>
				<view v-else class="club-stats-grid">
					<view class="club-stat-card" @click="navTo('/pages/club/list')">
						<view class="stat-num">{{ clubStats.clubCount || 0 }}</view>
						<view class="stat-label">社团总数</view>
					</view>
					<view class="club-stat-card" @click="navTo('/pages/club/member-list')">
						<view class="stat-num">{{ clubStats.memberCount || 0 }}</view>
						<view class="stat-label">成员总数</view>
					</view>
					<view class="club-stat-card" @click="navTo('/pages/club/transaction-list')">
						<view class="stat-num">{{ clubStats.monthTransactionCount || 0 }}</view>
						<view class="stat-label">本月交易数</view>
					</view>
					<view class="club-stat-card" @click="navTo('/pages/club/transaction-list')">
						<view class="stat-num">¥{{ ((clubStats.monthExpense || 0) / 100).toFixed(2) }}</view>
						<view class="stat-label">本月支出</view>
					</view>
					<view class="club-stat-card warn" @click="navTo('/pages/club/transaction-list')" v-if="clubStats.pendingTransactions > 0">
						<view class="stat-num">{{ clubStats.pendingTransactions }}</view>
						<view class="stat-label">待审批账单</view>
					</view>
					<view class="club-stat-card warn" @click="navTo('/pages/club/request-list')" v-if="clubStats.pendingRequests > 0">
						<view class="stat-num">{{ clubStats.pendingRequests }}</view>
						<view class="stat-label">待审批入社</view>
					</view>
				</view>

				<view v-if="clubStats.clubBudgetUsage && clubStats.clubBudgetUsage.length" style="margin-top: 20px;">
					<view class="uni-stat-card-header">社团预算使用率排行</view>
					<uni-table border stripe emptyText="暂无数据">
						<uni-tr>
							<uni-th align="center">社团名称</uni-th>
							<uni-th align="center">预算(元)</uni-th>
							<uni-th align="center">已支出(元)</uni-th>
							<uni-th align="center">使用率</uni-th>
						</uni-tr>
						<uni-tr v-for="item in clubStats.clubBudgetUsage" :key="item.clubId">
							<uni-td align="center">{{ item.clubName }}</uni-td>
							<uni-td align="center">¥{{ (item.budget / 100).toFixed(2) }}</uni-td>
							<uni-td align="center">¥{{ (item.spent / 100).toFixed(2) }}</uni-td>
							<uni-td align="center">
								<text :style="{color: item.usageRate >= 80 ? '#e74c3c' : item.usageRate >= 50 ? '#f39c12' : '#27ae60'}">
									{{ item.usageRate }}%
								</text>
							</uni-td>
						</uni-tr>
					</uni-table>
				</view>
			</view>
		</view>

	</view>
</template>

<script>
	export default {
		data() {
			return {
				showdbInit: false,
				clubStats: {},
				clubStatsLoading: false
			}
		},
		onReady() {
			this.loadClubStats()
			this.checkdbInit()
		},
		methods: {
			async loadClubStats() {
				this.clubStatsLoading = true
				try {
					const clubCo = uniCloud.importObject('club-co')
					this.clubStats = await clubCo.getDashboardStats()
				} catch (err) {
					console.error('加载社团统计失败', err)
				} finally {
					this.clubStatsLoading = false
				}
			},

			navTo(url, id) {
				if (url.indexOf('http') > -1) {
					window.open(url)
				} else {
					if (id) {
						url = `${url}?appid=${id}`
					}
					uni.navigateTo({ url })
				}
			},

			toUrl(url) {
				// #ifdef H5
				window.open(url, "_blank")
				// #endif
			},

			async checkdbInit() {
				const db = uniCloud.database()
				let res = await db.collection('opendb-admin-menus').count()
				this.showdbInit = (!res.result || res.result.total === 0) ? true : false
				if (this.showdbInit) {
					uni.showModal({
						title: "重要提示",
						content: `检测到您未初始化数据库，请先右键uni-admin项目根目下的 uniCloud/database 目录，执行初始化云数据库，否则左侧无法显示菜单等数据`,
						showCancel: false,
						confirmText: "我知道了"
					})
				}
			}
		}
	}
</script>

<style>
	.uni-stat-card-header {
		display: flex;
		justify-content: space-between;
		color: #555;
		font-size: 14px;
		font-weight: 600;
		padding: 10px 0;
		margin-bottom: 15px;
	}

	.club-stats-grid {
		display: flex;
		flex-wrap: wrap;
		gap: 16px;
	}
	.club-stat-card {
		flex: 1;
		min-width: 140px;
		background: #f8f9fa;
		border-radius: 8px;
		padding: 20px 16px;
		text-align: center;
		cursor: pointer;
		transition: all 0.2s;
		border: 1px solid #e8e8e8;
	}
	.club-stat-card:hover {
		transform: translateY(-2px);
		box-shadow: 0 4px 12px rgba(0,0,0,0.1);
	}
	.club-stat-card .stat-num {
		font-size: 28px;
		font-weight: bold;
		color: #007AFF;
		line-height: 1.2;
	}
	.club-stat-card.warn .stat-num {
		color: #e74c3c;
	}
	.club-stat-card .stat-label {
		font-size: 13px;
		color: #666;
		margin-top: 8px;
	}
	.uni-loading {
		text-align: center;
		padding: 20px;
		color: #999;
	}
</style>
