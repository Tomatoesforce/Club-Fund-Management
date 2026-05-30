<template>
	<view class="fix-top-window">
		<view class="uni-header">
			<uni-stat-breadcrumb class="uni-stat-breadcrumb-on-phone" />
			<view class="uni-group">
				<button class="uni-button" type="warn" size="mini" :disabled="!selectedIndexs.length"
					@click="batchApprove">批量通过</button>
				<download-excel class="hide-on-phone" :fields="exportExcel.fields" :data="exportExcelData"
					:type="exportExcel.type" :name="exportExcel.filename">
					<button class="uni-button" type="primary" size="mini">导出Excel</button>
				</download-excel>
			</view>
		</view>
		<view style="padding: 12px 15px; background: #fff; border-bottom: 1px solid #ebeef5; font-size: 16px; font-weight: 600; color: #333;">入社审批</view>
		<view class="uni-container">
			<unicloud-db ref="udb" collection="club-requests" :where="where" page-data="replace"
				:orderby="orderby" :getcount="true" :page-size="options.pageSize"
				:page-current="options.pageCurrent" v-slot:default="{ data, pagination, loading, error, options: dbOptions }"
				loadtime="manual" @load="onqueryload">
				<uni-table ref="table" :loading="loading" border stripe type="selection" @selection-change="selectionChange">
					<uni-tr>
						<uni-th align="center">申请人</uni-th>
						<uni-th align="center">社团ID</uni-th>
						<uni-th align="center">理由</uni-th>
						<uni-th align="center" filter-type="select" :filter-data="options.filterData.status_localdata"
							@filter-change="filterChange($event, 'status')">状态</uni-th>
						<uni-th align="center">申请时间</uni-th>
					</uni-tr>
					<uni-tr v-for="(item,index) in data" :key="index">
						<uni-td align="center">{{item.userName}}</uni-td>
						<uni-td align="center">{{item.clubId}}</uni-td>
						<uni-td align="center">{{item.reason}}</uni-td>
						<uni-td align="center">{{statusText(item.status)}}</uni-td>
						<uni-td align="center"><uni-dateformat :date="item.createdAt"></uni-dateformat></uni-td>
					</uni-tr>
				</uni-table>
				<view class="uni-pagination-box">
					<uni-pagination show-icon show-page-size :page-size="pagination.size" v-model="pagination.current"
						:total="pagination.count" @change="onPageChanged" @pageSizeChange="changeSize" />
				</view>
			</unicloud-db>
		</view>
	</view>
</template>

<script>
const db = uniCloud.database()
const dbOrderBy = 'createdAt desc'
const pageSize = 20
const pageCurrent = 1

export default {
	data() {
		return {
			where: '',
			orderby: dbOrderBy,
			selectedIndexs: [],
			options: {
				pageSize, pageCurrent,
				filterData: {
					status_localdata: [
						{ text: "待审批", value: "pending", checked: true },
						{ text: "已通过", value: "approved" },
						{ text: "已拒绝", value: "rejected" }
					]
				}
			},
			exportExcel: {
				filename: "club-requests.xls", type: "xls",
				fields: { "申请人": "userName", "社团ID": "clubId", "理由": "reason", "状态": "status", "时间": "createdAt" }
			},
			exportExcelData: []
		}
	},
	onReady() {
		this._filter = {}
		this.$refs.udb.loadData()
	},
	methods: {
		statusText(s) {
			const map = { pending: '待审批', approved: '已通过', rejected: '已拒绝' }
			return map[s] || s
		},
		onqueryload(data) {
			for (const item of data) { item.createdAt = this.$formatDate(item.createdAt) }
			this.exportExcelData = data
		},
		loadData(clear = true) { this.$refs.udb.loadData({ clear }) },
		onPageChanged(e) {
			this.selectedIndexs.length = 0
			this.$refs.table.clearSelection()
			this.$refs.udb.loadData({ current: e.current })
		},
		changeSize(pageSize) {
			this.options.pageSize = pageSize
			this.options.pageCurrent = 1
			this.$nextTick(() => this.loadData())
		},
		selectionChange(e) { this.selectedIndexs = e.detail.index },
		async batchApprove() {
			const ids = this.selectedIndexs.map(i => this.$refs.udb.dataList[i]._id)
			try {
				await db.collection('club-requests').where({ _id: db.command.in(ids) })
					.update({ status: 'approved', reviewedAt: Date.now() })
				uni.showToast({ title: '审批完成' })
				this.$refs.table.clearSelection()
				this.loadData()
			} catch (err) {
				uni.showModal({ content: err.message || '操作失败', showCancel: false })
			}
		},
		filterChange(e, name) {
			this._filter[name] = { type: e.filterType, value: e.filter }
			const conditions = []
			for (const key in this._filter) {
				if (this._filter[key].value && this._filter[key].value.length) {
					conditions.push({ [key]: this._filter[key].value[0] })
				}
			}
			this.where = conditions.length ? db.command.and(conditions) : ''
			this.$nextTick(() => this.$refs.udb.loadData())
		}
	}
}
</script>
